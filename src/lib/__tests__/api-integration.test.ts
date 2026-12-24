/**
 * Tests d'intégration des routes API SmartPark.
 *
 * Contrairement aux tests unitaires (logique pure), ces tests exécutent les
 * handlers de routes Next.js contre la vraie base PostgreSQL :
 *  - contrôle de session (401 sans connexion) ;
 *  - contrôle de propriété anti-IDOR (403 sur la réservation d'autrui) ;
 *  - cycle de vie réel : réservation → check-in → paiement (Luhn) ;
 *  - cas limites : carte invalide, réservation inexistante, id non numérique.
 *
 * Prérequis : DATABASE_URL (fichier .env) et PostgreSQL joignable.
 * Sans base, la suite est automatiquement ignorée (describe.skipIf).
 * La session est simulée en mockant `next/headers` (cookies).
 */
import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, inArray, sql } from "drizzle-orm";

// ── Mock de la session : vi.hoisted garantit que le jar existe avant le
//    factory de vi.mock (hoisté au-dessus des imports par Vitest) ──
const cookieJar = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined,
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

import { db } from "@/db";
import { parkingSpots, reservations, users } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { refreshHeartbeats } from "@/lib/simulation";
import { createSession } from "@/lib/auth";
import { GET as getReceipt } from "@/app/api/reservations/[id]/receipt/route";
import { POST as createReservation } from "@/app/api/reservations/route";
import { PATCH as patchReservation } from "@/app/api/reservations/[id]/route";
import { GET as adminStats } from "@/app/api/admin/stats/route";
import { POST as simulate } from "@/app/api/simulate/route";
import { PATCH as agentConfirmCash } from "@/app/api/agent/reservations/[id]/route";
import { GET as agentOverview } from "@/app/api/agent/overview/route";

const STAMP = Date.now();
const EMAIL_A = `it-a-${STAMP}@smartpark.test`;
const EMAIL_B = `it-b-${STAMP}@smartpark.test`;

let userAId = 0;
let userBId = 0;
let adminId = 0;
let lotId = 0;

function patchRequest(body: unknown): Request {
  return new Request("http://localhost/api/test", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function postRequest(path: string, body: unknown): Request {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function ctx(id: number | string) {
  return { params: Promise.resolve({ id: String(id) }) };
}

async function setSession(userId: number) {
  cookieJar.clear();
  await createSession(userId);
}

describe.skipIf(!process.env.DATABASE_URL)(
  "Intégration des routes API (base PostgreSQL réelle)",
  () => {
    beforeAll(async () => {
      await ensureSeeded();
      // Les places doivent être attribuables : on émet le battement des
      // capteurs sains (comme le fait GET /api/parkings en production).
      await refreshHeartbeats();

      const [a] = await db
        .insert(users)
        .values({
          name: "IT User A",
          email: EMAIL_A,
          password: "not-used",
          plate: `ITA-${STAMP}`,
          trustScore: 80,
        })
        .returning();
      const [b] = await db
        .insert(users)
        .values({
          name: "IT User B",
          email: EMAIL_B,
          password: "not-used",
          plate: `ITB-${STAMP}`,
          trustScore: 80,
        })
        .returning();
      userAId = a.id;
      userBId = b.id;

      const admin = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, "admin@smartpark.dz"))
        .limit(1);
      adminId = admin[0]?.id ?? 0;

      const lots = await db.execute<{ id: number }>(sql`
        SELECT lot_id AS id FROM parking_spots
        WHERE status = 'free' AND sensor_ok = true
          AND last_heartbeat > now() - interval '10 minutes'
        GROUP BY lot_id ORDER BY COUNT(*) DESC LIMIT 1
      `);
      lotId = Number(lots.rows[0].id);
    }, 30_000);

    afterAll(async () => {
      await db.execute(sql`
        UPDATE parking_spots SET status = 'free', updated_at = now()
        WHERE status IN ('reserved','occupied')
          AND id IN (SELECT spot_id FROM reservations
                     WHERE user_id IN (${userAId}, ${userBId}))
      `);
      await db.execute(sql`
        DELETE FROM payments WHERE reservation_id IN
          (SELECT id FROM reservations WHERE user_id IN (${userAId}, ${userBId}))
      `);
      await db.execute(sql`
        DELETE FROM reservations WHERE user_id IN (${userAId}, ${userBId})
      `);
      await db.execute(sql`
        DELETE FROM audit_events WHERE user_id IN (${userAId}, ${userBId})
      `);
      await db.delete(users).where(inArray(users.id, [userAId, userBId]));
      cookieJar.clear();
    });

    it("refuse toute modification sans session (401)", async () => {
      cookieJar.clear();
      const res = await patchReservation(patchRequest({ action: "cancel" }), ctx(1));
      expect(res.status).toBe(401);
    });

    it("refuse l'accès à la réservation d'un autre utilisateur (403, anti-IDOR)", async () => {
      // 1. Le client A crée une réservation
      await setSession(userAId);
      const created = await createReservation(
        postRequest("/api/reservations", { lotId, durationMin: 60 }),
      );
      expect(created.status).toBe(201);
      const payload = (await created.json()) as { reservation: { id: number } };
      const reservationId = payload.reservation.id;

      // 2. Le client B tente d'annuler la réservation de A → 403
      await setSession(userBId);
      const denied = await patchReservation(
        patchRequest({ action: "cancel" }),
        ctx(reservationId),
      );
      expect(denied.status).toBe(403);
      const deniedBody = (await denied.json()) as { error: string };
      expect(deniedBody.error).toMatch(/autre utilisateur/);

      // 3. L'intrus n'a PAS modifié la réservation
      const still = await db
        .select({ status: reservations.status })
        .from(reservations)
        .where(eq(reservations.id, reservationId))
        .limit(1);
      expect(still[0].status).toBe("pending");

      // 4. L'administrateur peut y accéder
      await setSession(adminId);
      const adminOk = await patchReservation(
        patchRequest({ action: "cancel" }),
        ctx(reservationId),
      );
      expect(adminOk.status).toBe(200);

      // 5. Le propriétaire lui-même peut annuler sa propre réservation
      await setSession(userAId);
      const second = await createReservation(
        postRequest("/api/reservations", { lotId, durationMin: 60 }),
      );
      expect(second.status).toBe(201);
      const secondPayload = (await second.json()) as { reservation: { id: number } };
      const own = await patchReservation(
        patchRequest({ action: "cancel" }),
        ctx(secondPayload.reservation.id),
      );
      expect(own.status).toBe(200);
    }, 30_000);

    it("exécute le cycle réel réservation → check-in → paiement (Luhn)", async () => {
      await setSession(userAId);

      // 1. Réservation : la place est verrouillée
      const created = await createReservation(
        postRequest("/api/reservations", { lotId, durationMin: 45 }),
      );
      expect(created.status).toBe(201);
      const payload = (await created.json()) as {
        reservation: { id: number; spotId: number; status: string };
      };
      const { id, spotId } = payload.reservation;
      expect(payload.reservation.status).toBe("pending");

      const spot = await db
        .select({ status: parkingSpots.status })
        .from(parkingSpots)
        .where(eq(parkingSpots.id, spotId))
        .limit(1);
      expect(spot[0].status).toBe("reserved");

      // 2. Check-in
      const checkin = await patchReservation(patchRequest({ action: "checkin" }), ctx(id));
      expect(checkin.status).toBe(200);

      // 3. Carte invalide (Luhn échoue) → 422
      const badCard = await patchReservation(
        patchRequest({ action: "checkout", method: "cib", cardNumber: "4242424242424241" }),
        ctx(id),
      );
      expect(badCard.status).toBe(422);

      // 4. Carte valide → 200, réservation completed, place libérée
      const goodCard = await patchReservation(
        patchRequest({ action: "checkout", method: "cib", cardNumber: "4242424242424242" }),
        ctx(id),
      );
      expect(goodCard.status).toBe(200);
      const receipt = (await goodCard.json()) as {
        receipt: { amount: number; reference: string; method: string };
      };
      expect(receipt.receipt.amount).toBeGreaterThan(0);
      expect(receipt.receipt.method).toBe("cib");
      expect(receipt.receipt.reference).toMatch(/^SP-/);

      const finalSpot = await db
        .select({ status: parkingSpots.status })
        .from(parkingSpots)
        .where(eq(parkingSpots.id, spotId))
        .limit(1);
      expect(["free", "maintenance"]).toContain(finalSpot[0].status);

      const finalRes = await db
        .select({ status: reservations.status, amountFinal: reservations.amountFinal })
        .from(reservations)
        .where(eq(reservations.id, id))
        .limit(1);
      expect(finalRes[0].status).toBe("completed");
      expect(finalRes[0].amountFinal).toBeGreaterThan(0);
    }, 30_000);

    it("respecte la zone choisie (Nord/Sud) et refuse une zone inconnue", async () => {
      await setSession(userAId);

      // Zone du parking de test qui possède au moins une place fiable
      const zoneRes = await db.execute<{ zone: string }>(sql`
        SELECT zone FROM parking_spots
        WHERE lot_id = ${lotId} AND status = 'free' AND sensor_ok = true
          AND last_heartbeat > now() - interval '10 minutes'
        GROUP BY zone ORDER BY COUNT(*) DESC LIMIT 1
      `);
      const wantedZone = zoneRes.rows[0].zone;

      const created = await createReservation(
        postRequest("/api/reservations", { lotId, durationMin: 60, zone: wantedZone }),
      );
      expect(created.status).toBe(201);
      const payload = (await created.json()) as {
        reservation: { id: number; zone: string };
      };
      // La place attribuée est bien dans la zone demandée
      expect(payload.reservation.zone).toBe(wantedZone);

      const cancel = await patchReservation(
        patchRequest({ action: "cancel" }),
        ctx(payload.reservation.id),
      );
      expect(cancel.status).toBe(200);
      // Neutralise cette annulation de test pour ne pas pénaliser les tests suivants
      await db.execute(
        sql`DELETE FROM audit_events WHERE user_id = ${userAId} AND kind = 'reservation.cancel'`,
      );

      // Zone inexistante → 400
      const bad = await createReservation(
        postRequest("/api/reservations", { lotId, durationMin: 60, zone: "Zone-Inexistante" }),
      );
      expect(bad.status).toBe(400);
    }, 30_000);

    it("paiement espèces : le client demande, seul l'agent du parking confirme et génère le reçu", async () => {
      await setSession(userAId);

      // 1. Réservation + check-in
      const created = await createReservation(
        postRequest("/api/reservations", { lotId, durationMin: 60 }),
      );
      expect(created.status).toBe(201);
      const { reservation } = (await created.json()) as {
        reservation: { id: number; spotId: number };
      };
      const checkin = await patchReservation(patchRequest({ action: "checkin" }), ctx(reservation.id));
      expect(checkin.status).toBe(200);

      // 2. Le client choisit « espèces » : demande seulement, PAS de paiement complété
      const cash = await patchReservation(
        patchRequest({ action: "checkout", method: "especes" }),
        ctx(reservation.id),
      );
      expect(cash.status).toBe(200);
      const cashBody = (await cash.json()) as { pending: boolean; status: string; receipt?: unknown };
      expect(cashBody.pending).toBe(true);
      expect(cashBody.status).toBe("awaiting_cash");
      expect(cashBody.receipt).toBeUndefined();

      const afterRequest = await db
        .select({ status: reservations.status, amountFinal: reservations.amountFinal })
        .from(reservations)
        .where(eq(reservations.id, reservation.id))
        .limit(1);
      expect(afterRequest[0].status).toBe("awaiting_cash");
      expect(afterRequest[0].amountFinal).toBeNull();

      // 3. Le client ne peut PAS confirmer lui-même l'encaissement (403)
      const selfConfirm = await agentConfirmCash(
        patchRequest({ action: "confirm_cash" }),
        ctx(reservation.id),
      );
      expect(selfConfirm.status).toBe(403);

      // 4. Un autre client non plus (403)
      await setSession(userBId);
      const otherConfirm = await agentConfirmCash(
        patchRequest({ action: "confirm_cash" }),
        ctx(reservation.id),
      );
      expect(otherConfirm.status).toBe(403);

      // 5. L'agent du parking affecté confirme → completed + reçu
      const agentRow = await db.execute<{ id: number }>(sql`
        SELECT id FROM users WHERE role = 'agent' AND assigned_lot_id = ${lotId} LIMIT 1
      `);
      const agentId = Number(agentRow.rows[0].id);
      await setSession(agentId);

      const overviewRes = await agentOverview();
      expect(overviewRes.status).toBe(200);
      const overview = (await overviewRes.json()) as { pendingCash: Array<{ reservationId: number }> };
      expect(overview.pendingCash.some((p) => p.reservationId === reservation.id)).toBe(true);

      const confirmed = await agentConfirmCash(
        patchRequest({ action: "confirm_cash" }),
        ctx(reservation.id),
      );
      expect(confirmed.status).toBe(200);
      const confirmedBody = (await confirmed.json()) as {
        receipt: { reference: string; method: string; cashier: string | null; amount: number };
      };
      expect(confirmedBody.receipt.method).toBe("especes");
      expect(confirmedBody.receipt.reference).toMatch(/^SP-ESP-/);
      expect(confirmedBody.receipt.cashier).toBeTruthy();
      expect(confirmedBody.receipt.amount).toBeGreaterThan(0);

      // Double confirmation refusée
      const again = await agentConfirmCash(
        patchRequest({ action: "confirm_cash" }),
        ctx(reservation.id),
      );
      expect(again.status).toBe(409);

      // 6. Le client propriétaire récupère son reçu ; un autre client est refusé
      await setSession(userAId);
      const receiptRes = await getReceipt(
        new Request(`http://localhost/api/reservations/${reservation.id}/receipt`),
        ctx(reservation.id),
      );
      expect(receiptRes.status).toBe(200);
      const receiptBody = (await receiptRes.json()) as { receipt: { reference: string; cashier: string | null } };
      expect(receiptBody.receipt.reference).toBe(confirmedBody.receipt.reference);
      expect(receiptBody.receipt.cashier).toBeTruthy();

      await setSession(userBId);
      const deniedReceipt = await getReceipt(
        new Request(`http://localhost/api/reservations/${reservation.id}/receipt`),
        ctx(reservation.id),
      );
      expect(deniedReceipt.status).toBe(403);
      await setSession(userAId);
    }, 30_000);

    it("renvoie 404 pour une réservation inexistante", async () => {
      await setSession(userAId);
      const res = await patchReservation(
        patchRequest({ action: "cancel" }),
        ctx(999_999_999),
      );
      expect(res.status).toBe(404);
    });

    it("renvoie 400 pour un identifiant non numérique", async () => {
      await setSession(userAId);
      const res = await patchReservation(patchRequest({ action: "cancel" }), ctx("abc"));
      expect(res.status).toBe(400);
    });

    it("refuse la réservation sans session (401) et borne la durée", async () => {
      cookieJar.clear();
      const anon = await createReservation(
        postRequest("/api/reservations", { lotId, durationMin: 60 }),
      );
      expect(anon.status).toBe(401);

      await setSession(userAId);
      const tooShort = await createReservation(
        postRequest("/api/reservations", { lotId, durationMin: 5 }),
      );
      expect(tooShort.status).toBe(201);
      const body = (await tooShort.json()) as {
        reservation: { id: number };
        quote: { billedMinutes: number };
      };
      // La durée minimale de facturation est 30 minutes
      expect(body.quote.billedMinutes).toBe(30);

      // Nettoyage immédiat de cette réservation de test
      const cancel = await patchReservation(
        patchRequest({ action: "cancel" }),
        ctx(body.reservation.id),
      );
      expect(cancel.status).toBe(200);
    }, 30_000);

    it("réserve les routes d'administration aux administrateurs (403 client, 200 admin)", async () => {
      // 1. Un client ne peut ni lire les statistiques ni piloter la simulation
      await setSession(userAId);
      const statsDenied = await adminStats();
      expect(statsDenied.status).toBe(403);
      const simDenied = await simulate(
        postRequest("/api/simulate", { action: "rush", mode: "auto" }),
      );
      expect(simDenied.status).toBe(403);

      // 2. Un visiteur sans session est aussi refusé
      cookieJar.clear();
      const anon = await adminStats();
      expect(anon.status).toBe(403);

      // 3. L'administrateur accède aux deux routes
      await setSession(adminId);
      const statsOk = await adminStats();
      expect(statsOk.status).toBe(200);
      const simOk = await simulate(
        postRequest("/api/simulate", { action: "rush", mode: "auto" }),
      );
      expect(simOk.status).toBe(200);
    }, 30_000);

    it("bloque un compte sous le seuil de confiance 40 avec HTTP 429", async () => {
      // Création d'un compte temporaire avec score 35 (< MIN_TRUST_SCORE = 40)
      const [low] = await db
        .insert(users)
        .values({
          name: "IT Low Trust",
          email: `it-low-${STAMP}@smartpark.test`,
          password: "not-used",
          plate: `LOW-${STAMP}`,
          trustScore: 35,
        })
        .returning();

      try {
        await setSession(low.id);
        const res = await createReservation(
          postRequest("/api/reservations", { lotId, durationMin: 60 }),
        );
        expect(res.status).toBe(429);
        const body = (await res.json()) as { error: string };
        expect(body.error).toMatch(/confiance/i);

        // Aucune réservation ne doit avoir été créée pour ce compte
        const created = await db
          .select({ id: reservations.id })
          .from(reservations)
          .where(eq(reservations.userId, low.id));
        expect(created.length).toBe(0);
      } finally {
        await db.execute(sql`DELETE FROM audit_events WHERE user_id = ${low.id}`);
        await db.delete(users).where(eq(users.id, low.id));
        await setSession(userAId);
      }
    }, 30_000);
  },
);

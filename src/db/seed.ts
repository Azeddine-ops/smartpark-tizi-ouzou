/**
 * Amorçage idempotent de la base SmartPark (jeu de données de démonstration).
 *
 * - 6 parcs de stationnement géolocalisés de Tizi-Ouzou, ancrés au graphe SIG ;
 * - ~310 places toutes libres au départ (mode réel) ;
 * - comptes admin + clients + un agent de guichet par parking ;
 * - aucun faux historique bloquant l'application ;
 * - un snapshot initial cohérent (310 places disponibles).
 *
 * Important pour les bases déjà déployées (Neon / Vercel) : chaque instruction
 * DDL est exécutée séparément. Ainsi une erreur sur un index ou une table ne
 * bloque plus les migrations de colonnes (assigned_lot_id, agent_id, etc.).
 */
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import {
  auditEvents,
  parkingLots,
  parkingSpots,
  payments,
  reservations,
  simState,
  snapshots,
  users,
} from "@/db/schema";
import { quoteParking } from "@/lib/pricing";

/** Création des tables (idempotente). */
const TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    password text NOT NULL,
    role text NOT NULL DEFAULT 'client',
    plate text NOT NULL UNIQUE,
    phone text,
    trust_score integer NOT NULL DEFAULT 80,
    assigned_lot_id integer,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS parking_lots (
    id serial PRIMARY KEY,
    slug text NOT NULL UNIQUE,
    name text NOT NULL,
    address text NOT NULL,
    node_key text NOT NULL,
    lat real NOT NULL,
    lng real NOT NULL,
    hourly_rate real NOT NULL,
    open_hour integer NOT NULL DEFAULT 6,
    close_hour integer NOT NULL DEFAULT 23,
    features jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS parking_spots (
    id serial PRIMARY KEY,
    lot_id integer NOT NULL REFERENCES parking_lots(id) ON DELETE CASCADE,
    code text NOT NULL,
    zone text NOT NULL,
    status text NOT NULL DEFAULT 'free',
    sensor_ok boolean NOT NULL DEFAULT true,
    sensor_fault_reason text,
    last_heartbeat timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS reservations (
    id serial PRIMARY KEY,
    code text NOT NULL UNIQUE,
    user_id integer NOT NULL REFERENCES users(id),
    spot_id integer NOT NULL REFERENCES parking_spots(id),
    lot_id integer NOT NULL REFERENCES parking_lots(id),
    status text NOT NULL DEFAULT 'pending',
    duration_min integer NOT NULL,
    amount_estimated real NOT NULL,
    amount_final real,
    payment_method text,
    rush_applied boolean NOT NULL DEFAULT false,
    expires_at timestamptz NOT NULL,
    checked_in_at timestamptz,
    completed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id serial PRIMARY KEY,
    reservation_id integer NOT NULL REFERENCES reservations(id),
    method text NOT NULL,
    amount real NOT NULL,
    status text NOT NULL,
    reference text NOT NULL,
    card_last4 text,
    agent_id integer,
    confirmed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS audit_events (
    id serial PRIMARY KEY,
    kind text NOT NULL,
    message text NOT NULL,
    user_id integer,
    lot_id integer,
    meta jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS snapshots (
    id serial PRIMARY KEY,
    tick integer NOT NULL,
    free integer NOT NULL,
    occupied integer NOT NULL,
    reserved integer NOT NULL,
    maintenance integer NOT NULL,
    defective integer NOT NULL,
    revenue real NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sim_state (
    id serial PRIMARY KEY,
    tick integer NOT NULL DEFAULT 0,
    rush_mode text NOT NULL DEFAULT 'auto',
    last_tick_at timestamptz NOT NULL DEFAULT now()
  )`,
];

/** Migrations douces pour les bases déjà déployées (Neon / Vercel). */
const MIGRATION_STATEMENTS = [
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_lot_id integer`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS trust_score integer NOT NULL DEFAULT 80`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS phone text`,
  `ALTER TABLE payments ADD COLUMN IF NOT EXISTS agent_id integer`,
  `ALTER TABLE payments ADD COLUMN IF NOT EXISTS confirmed_at timestamptz`,
  `ALTER TABLE payments ADD COLUMN IF NOT EXISTS card_last4 text`,
  `ALTER TABLE reservations ADD COLUMN IF NOT EXISTS payment_method text`,
  `ALTER TABLE reservations ADD COLUMN IF NOT EXISTS amount_final real`,
  `ALTER TABLE reservations ADD COLUMN IF NOT EXISTS rush_applied boolean NOT NULL DEFAULT false`,
  `ALTER TABLE reservations ADD COLUMN IF NOT EXISTS checked_in_at timestamptz`,
  `ALTER TABLE reservations ADD COLUMN IF NOT EXISTS completed_at timestamptz`,
  `ALTER TABLE parking_lots ADD COLUMN IF NOT EXISTS open_hour integer NOT NULL DEFAULT 6`,
  `ALTER TABLE parking_lots ADD COLUMN IF NOT EXISTS close_hour integer NOT NULL DEFAULT 23`,
  `ALTER TABLE parking_lots ADD COLUMN IF NOT EXISTS features jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE parking_spots ADD COLUMN IF NOT EXISTS sensor_fault_reason text`,
  `ALTER TABLE parking_spots ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now()`,
];

/** Index (non bloquants : une erreur ici n'empêche pas le reste). */
const INDEX_STATEMENTS = [
  `CREATE INDEX IF NOT EXISTS spots_lot_idx ON parking_spots(lot_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS spots_lot_code_uq ON parking_spots(lot_id, code)`,
  `CREATE INDEX IF NOT EXISTS spots_status_idx ON parking_spots(status)`,
  `CREATE INDEX IF NOT EXISTS res_user_idx ON reservations(user_id)`,
  `CREATE INDEX IF NOT EXISTS res_status_idx ON reservations(status)`,
  `CREATE INDEX IF NOT EXISTS audit_kind_idx ON audit_events(kind)`,
];

async function ensureTables(): Promise<void> {
  let critical: unknown = null;

  for (const statement of TABLE_STATEMENTS) {
    try {
      await db.execute(sql.raw(statement));
    } catch (e) {
      critical = e;
      console.error("[seed] création de table échouée :", statement.slice(0, 60), e);
    }
  }
  for (const statement of MIGRATION_STATEMENTS) {
    try {
      await db.execute(sql.raw(statement));
    } catch (e) {
      critical = e;
      console.error("[seed] migration échouée :", statement, e);
    }
  }
  for (const statement of INDEX_STATEMENTS) {
    try {
      await db.execute(sql.raw(statement));
    } catch (e) {
      // Index déjà existant ou données anciennes : non bloquant.
      console.error("[seed] index ignoré :", statement.slice(0, 60), e);
    }
  }

  // Si une table ou une migration a échoué, on laisse `seeded = false` pour
  // retenter proprement à la requête suivante (l'application se répare seule).
  if (critical) throw critical;
}

const LOTS = [
  {
    slug: "central",
    name: "Parking Central",
    address: "Place du 1er Novembre, Centre-ville",
    nodeKey: "L_central",
    lat: 36.7172,
    lng: 4.0501,
    hourlyRate: 40,
    zones: ["RDC", "Étage 1"],
    counts: 48,
    features: ["Vidéosurveillance", "Gardiennage 24/7", "Places PMR", "Couvert"],
  },
  {
    slug: "campus",
    name: "Parking Campus UMMO",
    address: "Hasnaoua, Avenue Aïssat Idir",
    nodeKey: "L_campus",
    lat: 36.7212,
    lng: 4.0456,
    hourlyRate: 20,
    zones: ["Nord", "Sud"],
    counts: 60,
    features: ["Tarif étudiant", "Recharge EV", "Places PMR"],
  },
  {
    slug: "hopital",
    name: "Parking Hôpital Nedir Mohamed",
    address: "Rue Colonel Amirouche",
    nodeKey: "L_hopital",
    lat: 36.7198,
    lng: 4.0545,
    hourlyRate: 30,
    zones: ["A", "B"],
    counts: 42,
    features: ["Accès Urgences", "Vidéosurveillance", "Places PMR"],
  },
  {
    slug: "stade",
    name: "Parking Stade 1er Novembre",
    address: "Rue du Stade, Quartier Est",
    nodeKey: "L_stade",
    lat: 36.7128,
    lng: 4.0582,
    hourlyRate: 25,
    zones: ["Tribunes", "Annexe"],
    counts: 54,
    features: ["Jours de match", "Gardiennage"],
  },
  {
    slug: "nouvelle-ville",
    name: "Parking Nouvelle Ville",
    address: "Rue de Boukhalfa, Nouvelle Ville",
    nodeKey: "L_nouvelle",
    lat: 36.7118,
    lng: 4.0432,
    hourlyRate: 25,
    zones: ["A", "B", "C"],
    counts: 66,
    features: ["Ombragé", "Recharge EV", "Vidéosurveillance"],
  },
  {
    slug: "gare",
    name: "Parking Gare Routière",
    address: "Rue de la Gare",
    nodeKey: "L_gare",
    lat: 36.7155,
    lng: 4.0532,
    hourlyRate: 45,
    zones: ["Court", "Long"],
    counts: 40,
    features: ["Dépose-minute", "Gardiennage 24/7", "Couvert"],
  },
];

let seeded = false;

export async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  try {
    await ensureSeededInner();
    seeded = true;
  } catch (e) {
    console.error("[seed] échec de l'amorçage, nouvelle tentative à la prochaine requête", e);
  }
}

const DEMO_ACCOUNTS = [
  { name: "Administrateur SmartPark", email: "admin@smartpark.dz", password: "$2b$10$a0hNInlYVIdCiM7/Q.WbPOiRc.Hm/ydCiIyQSdQvqpnd/MsXUz1sy", role: "admin" as const, plate: "ADMIN-000-00", phone: "+213 000 00 00 00", trustScore: 100 },
  { name: "Lylia Hamitouche", email: "lylia@smartpark.dz", password: "$2b$10$aEZlaJR5iZgvQfaGq9OlgOUcueiBYlroI5iTHWuNgQMhHWMHJuh7C", role: "client" as const, plate: "11426 · 116 · 15", phone: "+213 550 42 11 15", trustScore: 86 },
  { name: "Karim Meziane", email: "karim@smartpark.dz", password: "$2b$10$aEZlaJR5iZgvQfaGq9OlgOUcueiBYlroI5iTHWuNgQMhHWMHJuh7C", role: "client" as const, plate: "54321 · 200 · 15", phone: "+213 770 12 34 56", trustScore: 78 },
  { name: "Amina Belkacem", email: "amina@smartpark.dz", password: "$2b$10$aEZlaJR5iZgvQfaGq9OlgOUcueiBYlroI5iTHWuNgQMhHWMHJuh7C", role: "client" as const, plate: "98765 · 116 · 15", phone: "+213 661 98 76 54", trustScore: 92 },
];

/** Mots de passe en clair des comptes de démonstration (pour le réalignement automatique). */
const DEMO_PLAIN_PASSWORDS: Record<string, string> = {
  "admin@smartpark.dz": "admin123",
  "lylia@smartpark.dz": "client123",
  "karim@smartpark.dz": "client123",
  "amina@smartpark.dz": "client123",
};

/** Mot de passe en clair des agents de guichet. */
const AGENT_PLAIN_PASSWORD = "agent123";

/**
 * Agents de guichet : un agent par parking (encaissement des espèces).
 * Mot de passe de démonstration : agent123
 */
const DEMO_AGENTS = [
  { lotSlug: "central", name: "Agent Parkings Central" },
  { lotSlug: "campus", name: "Agent Campus UMMO" },
  { lotSlug: "hopital", name: "Agent Hôpital" },
  { lotSlug: "stade", name: "Agent Stade" },
  { lotSlug: "nouvelle-ville", name: "Agent Nouvelle Ville" },
  { lotSlug: "gare", name: "Agent Gare Routière" },
];
const AGENT_PASSWORD_HASH =
  "$2b$10$qDhjonf9lBAI8uQHg5kMTuJh77DS2o.AFsy8ompGUDid7eTAfdoKa";

/** Crée un agent de guichet par parking (idempotent, tolérant aux conflits). */
async function ensureDemoAgents(): Promise<void> {
  const lots = await db.select({ id: parkingLots.id, slug: parkingLots.slug }).from(parkingLots);
  for (const ag of DEMO_AGENTS) {
    try {
      const lot = lots.find((l) => l.slug === ag.lotSlug);
      if (!lot) continue;
      const email = `agent.${ag.lotSlug}@smartpark.dz`;
      const plate = `AGENT-${ag.lotSlug.toUpperCase()}`;
      const existing = await db
        .select({ id: users.id, password: users.password })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (existing.length === 0) {
        const plateTaken = await db.select({ id: users.id }).from(users).where(eq(users.plate, plate)).limit(1);
        if (plateTaken.length > 0) {
          console.error(`[seed] agent ${email} non créé : plaque ${plate} déjà utilisée`);
          continue;
        }
        await db
          .insert(users)
          .values({
            name: ag.name,
            email,
            password: AGENT_PASSWORD_HASH,
            role: "agent",
            plate,
            phone: "+213 000 00 00 00",
            trustScore: 100,
            assignedLotId: lot.id,
          })
          .onConflictDoNothing();
      } else {
        // Réaligne l'agent de démo si son mot de passe ou son rôle a dérivé.
        const pwdOk =
          existing[0].password === AGENT_PASSWORD_HASH ||
          (await bcrypt.compare(AGENT_PLAIN_PASSWORD, existing[0].password));
        if (!pwdOk || process.env.RESET_DEMO_PASSWORDS === "1") {
          await db
            .update(users)
            .set({ role: "agent", password: AGENT_PASSWORD_HASH, assignedLotId: lot.id })
            .where(eq(users.email, email));
        }
      }
    } catch (e) {
      // Un agent en erreur ne doit pas empêcher la création des autres.
      console.error(`[seed] agent ${ag.lotSlug} :`, e);
    }
  }
}

/** Crée (ou met à jour) les comptes de démonstration — idempotent. */
async function ensureDemoAccounts(): Promise<void> {
  for (const acc of DEMO_ACCOUNTS) {
    try {
      const existing = await db
        .select({ id: users.id, password: users.password })
        .from(users)
        .where(eq(users.email, acc.email))
        .limit(1);
      // Comptes de démo : si le mot de passe stocké ne correspond plus au mot
      // de passe de démonstration (ancienne base Neon), il est réaligné
      // automatiquement. Sinon le compte existant n'est pas modifié.
      // RESET_DEMO_PASSWORDS=1 force le réalignement dans tous les cas.
      if (existing.length === 0) {
        const plateTaken = await db
          .select({ id: users.id, email: users.email })
          .from(users)
          .where(eq(users.plate, acc.plate))
          .limit(1);
        if (plateTaken.length > 0) {
          // Ancienne base Neon : le compte de démo existait avec un email
          // technique (legacy-N@smartpark.local). On le renomme avec l'email
          // de démonstration au lieu de le laisser inaccessible.
          if (plateTaken[0].email.toLowerCase().endsWith("@smartpark.local")) {
            await db
              .update(users)
              .set({
                email: acc.email,
                name: acc.name,
                password: acc.password,
                role: acc.role,
                phone: acc.phone,
                trustScore: acc.trustScore,
              })
              .where(eq(users.id, plateTaken[0].id));
            continue;
          }
          console.error(`[seed] compte ${acc.email} non créé : plaque ${acc.plate} déjà utilisée`);
          continue;
        }
        await db.insert(users).values(acc).onConflictDoNothing();
      } else {
        const plain = DEMO_PLAIN_PASSWORDS[acc.email] ?? "";
        const pwdOk =
          existing[0].password === acc.password ||
          (plain !== "" && (await bcrypt.compare(plain, existing[0].password)));
        if (!pwdOk || process.env.RESET_DEMO_PASSWORDS === "1") {
          await db
            .update(users)
            .set({ role: acc.role, password: acc.password, name: acc.name })
            .where(eq(users.email, acc.email));
        }
      }
    } catch (e) {
      console.error(`[seed] compte ${acc.email} :`, e);
    }
  }
}

async function ensureSeededInner(): Promise<void> {
  // 1. Tables + migrations (bloquant si échec : on retentera).
  await ensureTables();

  // 2. Comptes de démonstration (tolérant : un conflit n'arrête pas la suite).
  await ensureDemoAccounts();

  const existing = await db.select({ id: parkingLots.id }).from(parkingLots).limit(1);
  if (existing.length > 0) {
    // Base déjà initialisée : on s'assure seulement que les agents de guichet existent.
    await ensureDemoAgents();
    return;
  }

  const now = Date.now();
  const lotRows = await db.insert(parkingLots).values(LOTS.map(({ counts: _c, zones: _z, ...l }) => l)).returning();

  // Places + capteurs
  const spotValues: (typeof parkingSpots.$inferInsert)[] = [];
  for (const [li, lot] of LOTS.entries()) {
    const lotRow = lotRows[li];
    const perZone = Math.ceil(lot.counts / lot.zones.length);
    for (const zone of lot.zones) {
      for (let i = 1; i <= perZone; i++) {
        spotValues.push({
          lotId: lotRow.id,
          zone,
          code: `${zone.replace(/\s/g, "")[0]}-${String(i).padStart(2, "0")}`,
          status: "free",
          sensorOk: true,
          sensorFaultReason: null,
          lastHeartbeat: new Date(now),
        });
      }
    }
  }
  const spotRows = await db.insert(parkingSpots).values(spotValues).returning();

  // État initial réel : aucune fausse réservation, aucun faux paiement
  const totalSpots = spotRows.length;
  await db.insert(snapshots).values({
    tick: 1,
    free: totalSpots,
    occupied: 0,
    reserved: 0,
    maintenance: 0,
    defective: 0,
    revenue: 0,
    createdAt: new Date(now),
  });

  await db.insert(simState).values({ tick: 1, rushMode: "auto" });

  await db.insert(auditEvents).values({
    kind: "system.seed",
    message: "Réseau SmartPark initialisé en mode réel : 6 parcs, 310 places libres, comptes de démonstration prêts.",
  });
  await ensureDemoAgents();
}

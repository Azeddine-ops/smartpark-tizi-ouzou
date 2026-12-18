/**
 * Tests unitaires — contrôle d'autorisation sur les réservations.
 *
 * Vérifie la règle anti-IDOR : un client ne modifie que SES réservations,
 * un administrateur peut modifier toutes les réservations.
 */
import { describe, expect, it } from "vitest";
import { OWNERSHIP_DENIED, canModifyReservation } from "@/lib/authorization";

describe("canModifyReservation", () => {
  const ownedByA = { userId: 1 };
  const ownedByB = { userId: 2 };

  it("autorise le propriétaire sur sa propre réservation", () => {
    expect(canModifyReservation({ id: 1, role: "client" }, ownedByA)).toBe(true);
  });

  it("refuse un client qui tente de modifier la réservation d'un autre", () => {
    expect(canModifyReservation({ id: 1, role: "client" }, ownedByB)).toBe(false);
  });

  it("autorise un administrateur sur la réservation d'un autre utilisateur", () => {
    expect(canModifyReservation({ id: 99, role: "admin" }, ownedByB)).toBe(true);
  });

  it("n'autorise pas un rôle inconnu à usurper l'admin", () => {
    expect(canModifyReservation({ id: 2, role: "superuser" }, ownedByA)).toBe(false);
  });

  it("distingue deux utilisateurs de même rôle", () => {
    expect(canModifyReservation({ id: 2, role: "client" }, ownedByA)).toBe(false);
    expect(canModifyReservation({ id: 2, role: "client" }, ownedByB)).toBe(true);
  });

  it("expose un message d'erreur constant", () => {
    expect(OWNERSHIP_DENIED).toMatch(/autre utilisateur/);
  });
});

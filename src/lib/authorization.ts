/**
 * Contrôle d'autorisation sur les réservations (ENF-04 / sécurité).
 *
 * Règle métier : un utilisateur ne peut agir que sur SES propres
 * réservations ; un administrateur peut agir sur toutes.
 *
 * Fonction pure — testable sans base de données ni HTTP
 * (cf. src/lib/__tests__/authorization.test.ts).
 */

export interface ActorLike {
  id: number;
  role: string;
}

export interface OwnedReservation {
  userId: number;
}

/** Vrai si l'acteur a le droit de modifier la réservation. */
export function canModifyReservation(
  actor: ActorLike,
  reservation: OwnedReservation,
): boolean {
  return actor.role === "admin" || actor.id === reservation.userId;
}

/** Message d'erreur constant retourné en HTTP 403. */
export const OWNERSHIP_DENIED =
  "Accès refusé : cette réservation appartient à un autre utilisateur.";

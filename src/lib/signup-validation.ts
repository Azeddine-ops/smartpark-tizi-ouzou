/** Contraintes de saisie pour l'inscription (partagées API + formulaire). */

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  plate: string;
  phone?: string;
};

export type SignupCheck = { ok: true } | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[\p{L}][\p{L}\s'’-]{1,59}$/u;
const PLATE_RE = /^(\d{5})[\s.\-·]+(\d{2,3})[\s.\-·]+(\d{2})$/;

/** Normalise la plaque : « 11426 · 116 · 15 » devient « 11426-116-15 ». */
export function normalizePlate(raw: string): string {
  const m = raw.trim().match(PLATE_RE);
  if (!m) return raw.trim();
  return `${m[1]}-${m[2]}-${m[3]}`;
}

export function validateSignup(input: SignupInput): SignupCheck {
  const name = String(input.name ?? "").trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "Le nom complet est obligatoire" };
  if (!NAME_RE.test(name)) {
    return { ok: false, error: "Le nom doit contenir 2 à 60 lettres (sans chiffres)" };
  }

  const email = String(input.email ?? "").trim().toLowerCase();
  if (!email) return { ok: false, error: "L'adresse email est obligatoire" };
  if (email.length > 120 || !EMAIL_RE.test(email)) {
    return { ok: false, error: "Adresse email invalide (exemple : nom@exemple.com)" };
  }

  const password = String(input.password ?? "");
  if (password.length < 8) {
    return { ok: false, error: "Le mot de passe doit contenir au moins 8 caractères" };
  }
  if (password.length > 72) {
    return { ok: false, error: "Le mot de passe ne doit pas dépasser 72 caractères" };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { ok: false, error: "Le mot de passe doit contenir au moins une lettre et un chiffre" };
  }

  const plateRaw = String(input.plate ?? "").trim();
  if (!plateRaw) return { ok: false, error: "Le matricule (plaque) est obligatoire" };
  const pm = plateRaw.match(PLATE_RE);
  if (!pm) {
    return {
      ok: false,
      error: "Matricule invalide : format 5 chiffres - 2 ou 3 chiffres - code wilaya (ex. 11426-116-15)",
    };
  }
  const wilaya = Number(pm[3]);
  if (wilaya < 1 || wilaya > 58) {
    return { ok: false, error: "Matricule invalide : le code wilaya doit être entre 01 et 58" };
  }

  const phone = String(input.phone ?? "").trim();
  if (phone) {
    const compact = phone.replace(/[\s.\-]/g, "");
    const local = compact.startsWith("+213")
      ? "0" + compact.slice(4)
      : compact.startsWith("213")
        ? "0" + compact.slice(3)
        : compact;
    if (!/^0[5-7]\d{8}$/.test(local)) {
      return { ok: false, error: "Téléphone invalide : 10 chiffres commençant par 05, 06 ou 07 (ex. 0550123456)" };
    }
  }

  return { ok: true };
}

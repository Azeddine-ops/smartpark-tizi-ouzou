# SmartPark Tizi-Ouzou 🅿️

> Stationnement intelligent pour la ville de Tizi-Ouzou — mini-projet du module
> **Assurance Qualité Logiciel**, Master 1 ISI, Université Mouloud Mammeri (UMMTO), 2026/2027.
> Chargée du module : Pr F. Dahmani-Bouarab.

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle%20ORM-336791)
![Tests](https://img.shields.io/badge/Vitest-56%20tests%20passent-success)
![Docs](https://img.shields.io/badge/TypeDoc-g%C3%A9n%C3%A9r%C3%A9e-blue)

## Fonctionnalités

- **SIG temps réel** : carte vectorielle de Tizi-Ouzou (22 nœuds routiers, 38 tronçons nommés), état des 6 parcs rafraîchi toutes les 4 s.
- **Optimisation d'itinéraire** : Dijkstra pondéré par la congestion (heures de pointe + pic du vendredi midi).
- **Réservation atomique avec choix de zone** : l'utilisateur choisit le parking, la zone exacte (Nord / Sud / A / B…) et la durée. `SELECT … FOR UPDATE SKIP LOCKED` — impossible d'envoyer deux conducteurs sur la même place, ou vers une place à capteur défectueux. Si la zone est complète, l'API propose les autres zones libres du parking.
- **Paiement algérien** : cartes CIB / Edahabia (−5 %, contrôle de Luhn) ou espèces au guichet, montants en DA.
- **Agent de guichet** : un agent par parking. Pour les espèces, le client envoie seulement une demande ; seul l'agent du parking (page `/agent`) encaisse et confirme. Le client ne peut jamais confirmer lui-même un paiement agent.
- **Reçu officiel** : reçu imprimable (PDF via impression navigateur) disponible après paiement carte ou après confirmation de l'agent.
- **Administration étendue** : réservations, paiements, tarifs et horaires des parkings, maintenance des capteurs, agents de guichet (création / affectation / suppression), score de confiance des clients.
- **Anti-fausse demande** : score de confiance, limites d'annulation, pénalité no-show.
- **Chatbot « Sahbi »** d'orientation des nouveaux utilisateurs (français + contexte local).
- **Salle de contrôle** : simulation IoT, graphiques BI, journal d'audit, gestion des pannes capteurs.
- **Spécification traçable** : `/spec` — ambiguïtés, EF/ENF, user stories Gherkin, matrice exigence → code → test.

## Structure

```
src/
├── app/            pages & API routes (Next.js App Router)
├── components/     carte SVG, chatbot, paiement, salle de contrôle…
├── lib/            logique métier pure (geo/Dijkstra, pricing, reliability, chatbot)
└── db/             schéma Drizzle + amorçage (auto-création des tables)
```

## Démarrage local

```bash
npm install
cp .env.example .env        # adapter DATABASE_URL
npm run build && npm run start
```

> Les tables et le jeu de démonstration (6 parcs, 310 places instrumentées)
> sont **créés automatiquement au premier lancement** — aucune migration manuelle.

## Qualité

```bash
npx vitest run   # 56 tests : 46 unitaires + 10 d'intégration (géo, tarifs, fiabilité, anti-fraude, chatbot, autorisation, routes API, zone, paiement agent + reçu)
npm run docs     # régénère la documentation TypeDoc dans public/docs
```

Documentation technique générée (TypeDoc) : `/docs/index.html`.

## Comptes de démonstration (créés au premier lancement)

| Rôle | Email | Mot de passe |
| --- | --- | --- |
| Administrateur | `admin@smartpark.dz` | `admin123` |
| Client | `lylia@smartpark.dz` | `client123` |
| Agents de guichet (un par parking) | `agent.central@smartpark.dz`, `agent.campus@smartpark.dz`, `agent.hopital@smartpark.dz`, `agent.stade@smartpark.dz`, `agent.nouvelle-ville@smartpark.dz`, `agent.gare@smartpark.dz` | `agent123` |

Ces comptes sont créés une seule fois. Leur mot de passe et leur rôle ne sont jamais réécrits au redémarrage. Pour une base déjà existante, lancez une fois avec `RESET_DEMO_PASSWORDS=1`.

## Sécurité

- Sessions signées en JWT HS256 (cookie `httpOnly`). `JWT_SECRET` est recommandé en production ; s'il est absent, un secret stable est dérivé de `DATABASE_URL`.
- Mots de passe hachés avec bcrypt.
- Routes d'administration (`/api/admin/*`) et salle de contrôle (`/api/simulate`) réservées au rôle `admin` (HTTP 403 sinon).
- Routes agent (`/api/agent/*`) réservées au rôle `agent`, limitées au parking affecté.
- Paiement en espèces : le client ne peut que créer la demande ; la confirmation est réservée à l'agent du parking (ou à un admin), avec audit de l'agent encaisseur.
- Contrôle de propriété sur les réservations (anti-IDOR, HTTP 403).
- Aucun numéro de carte n'est stocké : contrôle de Luhn côté serveur et 4 derniers chiffres seulement.
- SQL paramétré via Drizzle et balises `sql`.

## Variables d'environnement

Voir `.env.example` :

- `DATABASE_URL` — chaîne de connexion PostgreSQL (obligatoire).
- `JWT_SECRET` — secret de signature des sessions (recommandé ; repli automatique dérivé de `DATABASE_URL`).


## Pile technique

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Drizzle ORM · PostgreSQL ·
Framer Motion · Recharts · qrcode.react · Vitest · TypeDoc

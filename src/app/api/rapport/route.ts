export const dynamic = "force-dynamic";

const RAPPORT = `
UNIVERSITÉ MOULOUD MAMMERI DE TIZI-OUZOU
Département d'Informatique — Master 1 ISI
Module : Assurance Qualité Logiciel — Année 2026/2027
Chargée du module : Pr F. DAHMANI-BOUARAB

═══════════════════════════════════════════════════════════
       RAPPORT DE MINI-PROJET : SMARTPARK TIZI-OUZOU
  Système Intelligent de Gestion de Stationnement Urbain
═══════════════════════════════════════════════════════════

Réalisé par :
  • Amara Azeddine
  • Tamazirt Walid
  • Lotfi Ouhachi
  • Medjani Rezzak
  • Moula Idir
  • Abakar Radjab

Lien du prototype déployé : https://smartpark-tizi-ouzou.vercel.app
Lien du dépôt GitHub       : https://github.com/Azeddine-ops/smartpark-tizi-ouzou

───────────────────────────────────────────────────────────
                        SOMMAIRE
───────────────────────────────────────────────────────────
1. Introduction
2. Synthèse sur l'Ingénierie des Exigences
3. Synthèse sur les Outils de Tests Web
4. Développement du Prototype SmartPark
   4.1 Levée des ambiguïtés et hypothèses
   4.2 Exigences fonctionnelles (EF)
   4.3 Exigences non fonctionnelles (ENF)
   4.4 User Stories (critères Gherkin)
   4.5 Conception de la BDD et données spatiales
   4.6 Architecture et technologies
5. Tests Unitaires (Vitest)
6. Documentation Technique (TypeDoc)
7. Conclusion
8. Bibliographie

═══════════════════════════════════════════════════════════
1. INTRODUCTION
═══════════════════════════════════════════════════════════

L'urbanisation croissante de la ville de Tizi-Ouzou engendre
des défis majeurs en termes de mobilité et de stationnement.
Selon les estimations, un conducteur perd en moyenne 15 à 25
minutes à chercher une place, générant stress, pollution et
congestion, particulièrement aux heures de pointe (07h30-09h30,
12h00-14h00, 16h30-19h00) et le vendredi midi (spécificité
locale liée à la prière).

Le projet SmartPark s'inscrit dans une démarche « Smart City »
visant à résoudre ce problème par :
  • La détection en temps réel de l'occupation via capteurs IoT ;
  • L'optimisation d'itinéraire par l'algorithme de Dijkstra ;
  • Un système de réservation atomique et anti-fraude ;
  • L'adaptation au contexte algérien (paiement CIB/Edahabia/
    espèces, tarification en DA, heures de pointe locales).

Ce rapport présente la démarche qualité complète : de l'ingénierie
des exigences à la livraison d'un prototype fonctionnel déployé.

═══════════════════════════════════════════════════════════
2. SYNTHÈSE SUR L'INGÉNIERIE DES EXIGENCES
═══════════════════════════════════════════════════════════

2.1 Définition
L'ingénierie des exigences (Requirements Engineering) est la
discipline qui couvre l'élicitation, l'analyse, la spécification,
la validation et la gestion des besoins d'un système logiciel.

2.2 Méthodologies
┌─────────────────┬──────────────────────────────────────┐
│ Méthodologie     │ Description                         │
├─────────────────┼──────────────────────────────────────┤
│ KAOS            │ Orientée buts (Goal-Oriented RE),    │
│                 │ décomposition hiérarchique des        │
│                 │ objectifs en sous-buts et obstacles.  │
├─────────────────┼──────────────────────────────────────┤
│ Volere          │ Template structuré de spécification   │
│                 │ (fonctionnel + non fonctionnel),      │
│                 │ 27 catégories de besoins.             │
├─────────────────┼──────────────────────────────────────┤
│ Scrum/Agile     │ User Stories au format                │
│                 │ « En tant que… je veux… afin de… »    │
│                 │ avec critères d'acceptation Gherkin.  │
├─────────────────┼──────────────────────────────────────┤
│ IEEE 830/29148  │ Standard formel de rédaction SRS      │
│                 │ (Software Requirements Specification).│
└─────────────────┴──────────────────────────────────────┘

2.3 Langages de spécification
  • UML : diagrammes de cas d'utilisation, séquence, activité,
    classes — standard industriel pour la modélisation OO.
  • SysML : extension d'UML pour les systèmes complexes
    (blocs, exigences, paramètres).
  • Z / B : langages formels basés sur la logique des prédicats,
    permettant la preuve mathématique d'absence d'erreurs.
  • OCL (Object Constraint Language) : contraintes sur modèles UML.

2.4 Outils de génération de code
  • Acceleo (Eclipse) : génération MDA (Model-Driven Architecture)
    à partir de modèles UML/EMF.
  • Modelio : modélisation UML + génération Java/C++/Python.
  • Enterprise Architect (Sparx) : outil commercial complet,
    round-trip engineering UML ↔ code.
  • StarUML, Visual Paradigm, Papyrus.

2.5 Étude d'un professionnel fonctionnel (Business Analyst)
Le rôle de l'analyste fonctionnel dans le projet SmartPark :
  1) Élicitation : entretiens avec conducteurs, gardiens de
     parkings, exploitants à Tizi-Ouzou → besoins terrain.
  2) Analyse : détection des conflits (ex: deux conducteurs
     visent la même place au même instant).
  3) Spécification : rédaction des 12 EF et 8 ENF (cf. §4.2-4.3).
  4) Validation : revue avec les parties prenantes, prototypage
     rapide, tests d'acceptation Gherkin.

Exemple technique : pour l'EF-06 « Réservation atomique »,
l'analyste identifie le risque de condition de course (race
condition) et prescrit l'utilisation d'un verrouillage
transactionnel (SELECT … FOR UPDATE SKIP LOCKED) dans la BDD.

═══════════════════════════════════════════════════════════
3. SYNTHÈSE SUR LES OUTILS DE TESTS WEB
═══════════════════════════════════════════════════════════

3.1 Panorama des outils
┌──────────────────┬──────────────┬─────────────────────┐
│ Outil            │ Type         │ Usage               │
├──────────────────┼──────────────┼─────────────────────┤
│ Selenium         │ E2E          │ Automatisation      │
│                  │              │ navigateur (multi)   │
├──────────────────┼──────────────┼─────────────────────┤
│ Cypress          │ E2E          │ Tests front-end     │
│                  │              │ temps réel           │
├──────────────────┼──────────────┼─────────────────────┤
│ Playwright       │ E2E          │ Multi-navigateur    │
│                  │              │ (Chromium,FF,WebKit) │
├──────────────────┼──────────────┼─────────────────────┤
│ JUnit / TestNG   │ Unitaire     │ Classes Java         │
├──────────────────┼──────────────┼─────────────────────┤
│ Vitest ★         │ Unitaire     │ TypeScript/JS, rapide│
│ (outil utilisé)  │              │ compatible Jest      │
├──────────────────┼──────────────┼─────────────────────┤
│ JMeter / k6      │ Performance  │ Tests de charge      │
├──────────────────┼──────────────┼─────────────────────┤
│ Postman/Insomnia │ API          │ Tests endpoints REST │
├──────────────────┼──────────────┼─────────────────────┤
│ SonarQube        │ Statique     │ Qualité du code      │
└──────────────────┴──────────────┴─────────────────────┘

3.2 Outil utilisé dans ce projet : Vitest
Vitest est l'équivalent moderne de JUnit pour l'écosystème
TypeScript/JavaScript. Il offre :
  • Exécution ultra-rapide (< 500 ms pour 40 tests).
  • Syntaxe describe/it/expect identique à Jest.
  • Support natif de TypeScript sans configuration.
  • Isolation des tests par défaut.

Commande d'exécution : npx vitest run
Résultat : 4 suites, 40 tests, tous passent ✅

═══════════════════════════════════════════════════════════
4. DÉVELOPPEMENT DU PROTOTYPE SMARTPARK
═══════════════════════════════════════════════════════════

4.1 Levée des ambiguïtés

Ambiguïté 1 : Conflit d'accès simultané
  → Solution : verrouillage transactionnel (FOR UPDATE SKIP
    LOCKED). Deux conducteurs ne reçoivent JAMAIS la même place.

Ambiguïté 2 : Capteur défectueux — quand exclure une place ?
  → Solution : trois états (ok/muet/défectueux). Un capteur
    muet depuis >10 min exclut sa place de l'assignation.

Ambiguïté 3 : Paiement adapté à l'Algérie
  → Solution : CIB, Edahabia (remise −5%), espèces au gardien.
    Montants en DA, contrôle de Luhn, aucune donnée bancaire
    conservée.

Ambiguïté 4 : Fausses demandes de place
  → Solution : score de confiance (0-100), max 3 annulations/h,
    pénalité no-show (−10 pts), 2 réservations simultanées max.

Ambiguïté 5 : Heures de pointe
  → Solution : 07:30-09:30, 12:00-14:00, 16:30-19:00 + vendredi
    midi 11:30-13:30. Effets : temps ×1.35-1.6, tarif +25%.

Ambiguïté 6 : Dépendance réseau pour le SIG
  → Solution : carte vectorielle SVG locale, 22 nœuds routiers,
    38 tronçons nommés. Portable hors-ligne.

4.2 Exigences fonctionnelles (EF)

EF-01  Consulter l'occupation temps réel des 6 parcs
EF-02  Visualiser la ville sur carte SIG interactive
EF-03  Choisir une porte d'entrée et une durée de stationnement
EF-04  Calculer l'itinéraire optimal (Dijkstra + congestion)
EF-05  Recevoir un classement recommandé et justifié
EF-06  Réserver une place certifiée fiable (atomique)
EF-07  Obtenir un devis exact en DA
EF-08  Activer (check-in), prolonger, annuler une réservation
EF-09  Payer en CIB / Edahabia / espèces
EF-10  Bloquer les fausses demandes (anti-fraude)
EF-11  Être orienté par le chatbot « Sahbi »
EF-12  Superviser le réseau en salle de contrôle (admin)

4.3 Exigences non fonctionnelles (ENF)

ENF-01  Ergonomie : parcours ≤ 5 clics, responsive, français
ENF-02  Performance : réponses API < 100 ms local
ENF-03  Fiabilité : impossibilité structurelle d'envoyer vers
        une place occupée ou non certifiée
ENF-04  Sécurité : Luhn serveur, SQL paramétré, JWT + bcrypt
ENF-05  Adaptation locale : DA, CIB/Edahabia, vendredi
ENF-06  Traçabilité : journal d'audit complet
ENF-07  Testabilité : logique pure isolée, couverte par Vitest
ENF-08  Documentabilité : TSDoc → TypeDoc auto-générée

4.4 User Stories (critères Gherkin)

US-01 : Réserver une place fiable
  Étant donné  la porte Est sélectionnée et 60 min
  Quand       je clique « Réserver » sur le Parking Stade
  Alors       une place à capteur sain m'est attribuée,
              un QR + code m'est remis (15 min pour check-in)

US-02 : Payer par CIB à la sortie
  Étant donné  un stationnement actif de 87 min en pointe
  Quand       je saisis un numéro CIB valide (Luhn)
  Alors       montant +25% puis −5% encaissé, reçu émis,
              place libérée

US-03 : Éviter une place fantôme
  Étant donné  4 places libres à capteur défectueux
  Quand       le compteur est interrogé
  Alors       ces places sont en maintenance et exclues

US-04 : Sanctionner les fausses demandes
  Étant donné  3 annulations dans l'heure
  Quand       tentative d'une 4e réservation
  Alors       HTTP 429, score pénalisé, événement audité

US-05 : Contourner l'heure de pointe
  Étant donné  17h45, mode pointe actif
  Quand       calcul d'itinéraire Porte Nord → Gare
  Alors       Dijkstra pénalise voies urbaines (×1.6)

US-06 : Être guidé à la première utilisation
  Étant donné  ouverture du widget Sahbi
  Quand       « comment payer avec Edahabia ? »
  Alors       réponse en français avec remise carte

4.5 Conception de la BDD et données spatiales

8 tables PostgreSQL (via Drizzle ORM) :
  • users          : conducteurs + rôle (client/admin) + score
  • parking_lots   : 6 parcs géolocalisés (lat/lng, nœud SIG)
  • parking_spots  : ~310 places + état capteur (IoT)
  • reservations   : cycle complet pending→active→completed
  • payments       : CIB / Edahabia / espèces, réf. SATIM
  • audit_events   : journal de traçabilité
  • snapshots      : entrepôt BI (historique d'occupation)
  • sim_state      : état du simulateur de démonstration

Données spatiales :
  • Graphe routier : 22 nœuds, 38 tronçons nommés
  • Coordonnées GPS WGS84 pour chaque parking
  • Classes de voie : express/urban/local/access

4.6 Architecture et pile technique

Couche présentation :
  Next.js 16 (App Router) + React 19 + Tailwind CSS 4
  Framer Motion (animations) + Recharts (graphiques BI)
  qrcode.react (QR codes) + Lucide (icônes)

Couche logique métier (src/lib/) :
  geo.ts      — SIG local + Dijkstra + congestion
  pricing.ts  — tarification DA, Luhn, devis
  reliability.ts — santé capteurs, anti-fraude
  chatbot.ts  — moteur d'intentions « Sahbi »
  auth.ts     — JWT + bcrypt + sessions cookies

Couche données :
  PostgreSQL (Neon) + Drizzle ORM
  Transactions ACID pour les réservations

Flux de réservation :
  Client → POST /api/reservations
  → BEGIN TRANSACTION
  → SELECT … FOR UPDATE SKIP LOCKED (place libre + capteur OK)
  → UPDATE parking_spots SET status='reserved'
  → INSERT reservation
  → COMMIT
  → Réponse avec code QR

═══════════════════════════════════════════════════════════
5. TESTS UNITAIRES (Vitest — équivalent JUnit)
═══════════════════════════════════════════════════════════

4 suites de tests couvrant la logique métier critique :

geo.test.ts (7 tests) :
  ✓ Chaque porte → chaque parking est accessible
  ✓ Chemins contigus (tronçons réels)
  ✓ Tracé SVG valide
  ✓ Heure de pointe rallonge le trajet
  ✓ Plages de pointe algériennes détectées
  ✓ Pic du vendredi midi (prière)
  ✓ Noms de voies dans l'ordre

pricing.test.ts (10 tests) :
  ✓ Facturation minimale 30 min
  ✓ Base au prorata arrondi 5 DA
  ✓ Majoration +25% en pointe
  ✓ Remise e-paiement −5% ≤ espèces
  ✓ Luhn accepte 4242424242424242
  ✓ Luhn rejette 4242424242424241
  ✓ Masquage carte pour affichage
  ✓ Références de transaction uniques

reliability.test.ts (13 tests) :
  ✓ Capteur ok / muet / défectueux
  ✓ Garantie zéro place fantôme
  ✓ Blocage rafale d'annulations
  ✓ Blocage cumul de réservations
  ✓ Restriction sous seuil de confiance
  ✓ Codes de réservation lisibles

chatbot.test.ts (10 tests) :
  ✓ Salutation + menu
  ✓ Intention paiement CIB/Edahabia
  ✓ Tarifs et heures de pointe
  ✓ Réservation en étapes
  ✓ Annulation et score
  ✓ Capteurs défectueux
  ✓ Remerciements
  ✓ Message hors sujet → fallback

Exécution : npx vitest run → 40/40 tests passent ✅

═══════════════════════════════════════════════════════════
6. DOCUMENTATION TECHNIQUE (TypeDoc)
═══════════════════════════════════════════════════════════

Documentation HTML générée automatiquement depuis les
commentaires TSDoc du code source, accessible à l'adresse :
  https://smartpark-tizi-ouzou.vercel.app/docs/index.html

Modules documentés :
  • geo.ts : findRoute(), rushInfo(), edgeMinutes()…
  • pricing.ts : quoteParking(), luhnCheck(), formatDA()…
  • reliability.ts : sensorHealth(), assessFraud()…
  • chatbot.ts : reply(), WELCOME…
  • schema.ts : tables users, parking_lots, parking_spots…

═══════════════════════════════════════════════════════════
7. CONCLUSION
═══════════════════════════════════════════════════════════

Le prototype SmartPark démontre qu'une démarche rigoureuse
d'Assurance Qualité Logiciel permet de transformer un cahier
des charges complexe et ambigu en un système fiable, testé
et déployé.

Points forts du projet :
  • Fiabilité structurelle : impossibilité mathématique
    d'envoyer un conducteur vers une place occupée.
  • Adaptation locale : paiement algérien, heures de pointe
    de Tizi-Ouzou, pic du vendredi.
  • Traçabilité complète : exigence → code → test.
  • Portabilité : déployé sur Vercel, code sur GitHub,
    documentation générée automatiquement.
  • Innovation : SIG local, Dijkstra, chatbot, anti-fraude.

═══════════════════════════════════════════════════════════
8. BIBLIOGRAPHIE
═══════════════════════════════════════════════════════════

[1] Sommerville, I. (2016). Software Engineering, 10th Ed.
    Pearson. Chapitres 4-5 (Requirements Engineering).
[2] Pohl, K. (2010). Requirements Engineering: Fundamentals,
    Principles, and Techniques. Springer.
[3] IEEE 29148:2018 — Systems and software engineering —
    Life cycle processes — Requirements engineering.
[4] Dijkstra, E.W. (1959). A note on two problems in
    connexion with graphs. Numerische Mathematik.
[5] Documentation Next.js : https://nextjs.org/docs
[6] Documentation Drizzle ORM : https://orm.drizzle.team
[7] Documentation Vitest : https://vitest.dev
[8] Documentation TypeDoc : https://typedoc.org
[9] Norme ISO/IEC 25010:2011 — Modèle de qualité logicielle.
[10] SATIM (Société d'Automatisation des Transactions
     Interbancaires et de Monétique) — Spécifications CIB.

═══════════════════════════════════════════════════════════
              Rôles des membres du groupe
═══════════════════════════════════════════════════════════

  • Amara Azeddine     : Chef de projet, full-stack, déploiement,
                         intégration BDD / Neon
  • Tamazirt Walid     : Algorithme SIG/Dijkstra, logique géographique
  • Medjani Rezzak     : Réservation, QR code, paiement, flux métier
  • Moula Idir         : Anti-fraude, fiabilité capteurs, support MLD
  • Abakar Radjab      : Chatbot Sahbi, documentation TypeDoc, support rapport

═══════════════════════════════════════════════════════════
                        FIN DU RAPPORT
═══════════════════════════════════════════════════════════
`;

export async function GET() {
  return new Response(RAPPORT, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": "attachment; filename=Rapport_SmartPark_AQL_2026-2027.txt",
    },
  });
}

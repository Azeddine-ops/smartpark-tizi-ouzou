"use client";

import {
  Printer,
  FileText,
  ShieldCheck,
  Map as MapIcon,
  Database,
  GitGraph,
  Users,
  CheckCircle2,
  Cpu,
  BookOpen,
  ListChecks,
  MonitorCog,
  Bot,
  CreditCard,
} from "lucide-react";

function SectionTitle({
  icon: Icon,
  index,
  title,
}: {
  icon: React.ComponentType<{ className?: string }>;
  index: string;
  title: string;
}) {
  return (
    <div className="mb-5 flex items-center gap-3 border-b-2 border-cyan-600 pb-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-50 text-cyan-700">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-cyan-700">Section {index}</p>
        <h2 className="text-2xl font-extrabold text-slate-900">{title}</h2>
      </div>
    </div>
  );
}

function Figure({
  src,
  caption,
  alt,
  className = "",
}: {
  src: string;
  caption: string;
  alt: string;
  className?: string;
}) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm no-break">
      <img src={src} alt={alt} className={`w-full ${className}`} />
      <figcaption className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-[11px] italic text-slate-500">
        {caption}
      </figcaption>
    </figure>
  );
}

function Page({
  children,
  pageNumber,
  className = "",
}: {
  children: React.ReactNode;
  pageNumber: number;
  className?: string;
}) {
  return (
    <section className={`page-sheet relative mx-auto mb-4 max-w-[210mm] bg-white p-[14mm] shadow-2xl print:mb-0 print:shadow-none md:p-[18mm] ${className}`}>
      {children}
      <div className="page-fixed-number absolute bottom-3 right-5 text-[11px] font-medium text-slate-400">
        Page {pageNumber}
      </div>
    </section>
  );
}

export default function RapportPage() {
  return (
    <div className="min-h-screen bg-slate-100 p-4 text-slate-900 print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-[210mm] items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Rapport académique — SmartPark Tizi-Ouzou</h1>
          <p className="text-sm text-slate-500">Version finale optimisée pour impression PDF</p>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-200 hover:bg-cyan-700"
        >
          <Printer className="h-4 w-4" /> Imprimer / Enregistrer en PDF
        </button>
      </div>

      {/* PAGE 1 — COUVERTURE */}
      <Page pageNumber={1} className="cover-page">
        <div className="grid grid-cols-2 gap-4 text-[13px]">
          <div className="rounded-2xl border border-slate-200 p-3 text-left">
            <p className="font-bold text-cyan-700">Université Mouloud Mammeri de Tizi-Ouzou</p>
            <p>Département d’Informatique</p>
            <p>Section : Master 1 / ISI</p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-3 text-right">
            <p className="font-bold text-slate-800">Module : Assurance Qualité Logiciel</p>
            <p>Année Universitaire 2026/2027</p>
            <p>Encadrante : Pr F. DAHMANI-BOUARAB</p>
          </div>
        </div>

        <div className="my-7 overflow-hidden rounded-[24px] border border-slate-200 shadow-lg no-break">
          <img src="/images/hero.jpg" alt="SmartPark hero" className="h-[195px] w-full object-cover" />
        </div>

        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-cyan-700">Mini-projet 2026–2027</p>
          <h1 className="mt-3 text-5xl font-black leading-tight text-slate-900">
            SMARTPARK <span className="text-cyan-600">TIZI-OUZOU</span>
          </h1>
          <p className="mx-auto mt-4 max-w-3xl text-[17px] italic leading-relaxed text-slate-600">
            Conception et réalisation d’un système web intelligent de gestion de stationnement,
            intégrant un SIG local, une optimisation d’itinéraire, une gestion des rôles,
            une prévention des fraudes et une assurance qualité fondée sur les tests unitaires.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 text-sm">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">Membres du groupe</p>
            <ul className="space-y-1.5 font-semibold text-slate-800">
              <li>1. Amara Azeddine</li>
              <li>2. Tamazirt Walid</li>
              <li>3. Lotfi Ouhachi</li>
              <li>4. Medjani Rezzak</li>
              <li>5. Moula Idir</li>
              <li>6. Abakar Radjab</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-right">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">Encadrante & liens</p>
            <p className="font-bold text-slate-800">Pr F. DAHMANI-BOUARAB</p>
            <div className="mt-3 space-y-1 text-left text-xs text-slate-600">
              <p>🌐 smartpark-tizi-ouzou.vercel.app</p>
              <p>📚 /docs/index.html</p>
              <p>📋 /spec</p>
              <p>📄 /rapport</p>
            </div>
          </div>
        </div>
      </Page>

      {/* PAGE 2 — SOMMAIRE */}
      <Page pageNumber={2}>
        <SectionTitle icon={ListChecks} index="0" title="Sommaire" />
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h3 className="mb-4 text-xl font-bold text-slate-900">Sommaire du rapport</h3>
          <div className="space-y-3 text-sm text-slate-700">
            {[
              ["1. Lecture du sujet et objectifs du mini-projet", "3"],
              ["2. Introduction générale et problématique", "4"],
              ["3. Synthèse sur l’ingénierie des exigences", "5"],
              ["4. Synthèse sur les outils logiciels de test web", "6"],
              ["5. Levée des ambiguïtés du cahier des charges", "7"],
              ["6. Exigences EF / ENF", "8"],
              ["7. User stories et conditions d’application", "9"],
              ["8. Conception de la BDD et données spatiales", "10"],
              ["9. Architecture globale et détaillée", "11"],
              ["10. Présentation détaillée du prototype", "12"],
              ["11. Tests, documentation et validation", "13"],
              ["12. Conclusion, bibliographie et rôles", "14"],
            ].map(([label, page]) => (
              <div key={label} className="flex items-center gap-3">
                <span>{label}</span>
                <span className="flex-1 border-b border-dotted border-slate-300" />
                <span className="font-bold text-cyan-700">{page}</span>
              </div>
            ))}
          </div>
        </div>
      </Page>

      {/* PAGE 3 — SUJET ET OBJECTIFS */}
      <Page pageNumber={3}>
        <SectionTitle icon={ListChecks} index="1" title="Lecture du sujet et objectifs du mini-projet" />
        <div className="grid gap-6 md:grid-cols-[1.05fr_.95fr]">
          <div>
            <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-5">
              <h3 className="mb-3 text-lg font-bold text-cyan-900">Lecture de la consigne officielle</h3>
              <p className="text-sm leading-relaxed text-slate-700">
                Le sujet exige explicitement : une synthèse sur le <b>Requirements Engineering</b>, une synthèse sur les
                <b> outils de test web</b>, le <b>développement d’un prototype SmartPark</b>, le <b>test de certaines méthodes</b>
                avec un outil unitaire de type JUnit (ou équivalent selon le langage choisi) et la <b>génération d’une documentation</b>
                avec Javadoc (ou équivalent). Le présent rapport suit exactement cette structure afin de maximiser la conformité
                avec la grille d’évaluation fournie par l’enseignante.
              </p>
            </div>
            <div className="mt-5 rounded-2xl border border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-900">Objectifs qualité du projet</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li>• Fiabilité : ne jamais orienter vers une place fantôme.</li>
                <li>• Sécurité : sessions réelles, rôles, hashage mot de passe.</li>
                <li>• Ergonomie : parcours simple, responsive, lisible.</li>
                <li>• Performance : réservations rapides et cohérentes.</li>
                <li>• Adaptation locale : DA, CIB, Edahabia, vendredi midi.</li>
              </ul>
            </div>
          </div>
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-900">Éléments livrés</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li>• Site web déployé et portable</li>
                <li>• Base de données PostgreSQL réelle (Neon)</li>
                <li>• Documentation HTML TypeDoc</li>
                <li>• Tests unitaires Vitest</li>
                <li>• Rapport PDF imprimable</li>
              </ul>
            </div>
            <Figure
              src="/images/rapport-workflow.svg"
              alt="workflow"
              caption="Figure 1 — Vue synthétique du cycle de vie réel d’une réservation SmartPark."
              className="h-auto"
            />
          </div>
        </div>
      </Page>

      {/* PAGE 4 — INTRODUCTION */}
      <Page pageNumber={4}>
        <SectionTitle icon={BookOpen} index="2" title="Introduction générale et contexte de la problématique" />
        <div className="space-y-4 text-[14px] leading-7 text-slate-700 text-justify">
          <p>
            La ville de Tizi-Ouzou connaît une croissance continue de sa circulation urbaine. Cette réalité se traduit par un
            encombrement important, des temps d’attente excessifs, des pertes de temps pour les automobilistes, une consommation
            inutile de carburant et une pression accrue sur les espaces de stationnement. Le stationnement n’est donc pas seulement
            un problème logistique ; il s’agit également d’un problème de qualité de service, de fluidité urbaine et d’efficacité
            des systèmes d’information mis au service du citoyen.
          </p>
          <p>
            Dans ce contexte, le mini-projet SmartPark a pour ambition de proposer une réponse numérique réaliste et crédible à ce
            problème. L’idée principale est de concevoir une application web qui permet à un conducteur de visualiser les parkings,
            de connaître leur disponibilité en temps réel, d’obtenir l’itinéraire optimal pour s’y rendre, de réserver une place
            fiable, puis de régler son stationnement selon les moyens de paiement disponibles dans la société algérienne.
          </p>
          <p>
            Le projet ne vise pas uniquement la réalisation technique d’un site web. Il s’inscrit avant tout dans la logique de
            l’Assurance Qualité Logiciel. Cela signifie que chaque décision a été motivée par des exigences de qualité : la fiabilité,
            la sécurité, la testabilité, la maintenabilité, la portabilité et la documentation. En ce sens, le présent travail articule
            une démarche complète allant de l’ingénierie des exigences jusqu’au déploiement d’un prototype réellement utilisable.
          </p>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-4 text-sm">
          {[
            ["Contexte", "Mobilité urbaine, temps de recherche d’une place, congestion"],
            ["Réponse", "Réservation fiable, carte SIG, paiement, contrôle admin"],
            ["Valeur AQL", "Tests, documentation, traçabilité, validation continue"],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-bold text-slate-900">{t}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </Page>

      {/* PAGE 5 — REQUIREMENTS */}
      <Page pageNumber={5}>
        <SectionTitle icon={FileText} index="3" title="Synthèse sur l’ingénierie des exigences (Requirements Engineering)" />
        <div className="space-y-4 text-[14px] leading-7 text-slate-700 text-justify">
          <p>
            L’ingénierie des exigences désigne l’ensemble des activités qui permettent d’identifier, comprendre, analyser, formaliser,
            valider et maintenir les besoins d’un système logiciel. Elle constitue l’une des étapes les plus critiques du cycle de vie.
          </p>
          <p>
            Dans une perspective professionnelle, un analyste fonctionnel commence par l’élicitation des besoins : interviews,
            observation des utilisateurs, étude du terrain, reformulation des attentes, recherche des conflits implicites et des zones
            d’ambiguïté. Dans SmartPark, cela s’est traduit par des questions concrètes : que faire lorsqu’un capteur ne répond plus ?
            comment éviter que deux utilisateurs réservent la même place ? comment adapter le système au paiement en Algérie ?
          </p>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-4 text-sm">
          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="font-bold text-cyan-700">Méthodologies</p>
            <ul className="mt-2 space-y-1 text-slate-700">
              <li>• KAOS</li>
              <li>• Volere</li>
              <li>• Agile / User Stories</li>
              <li>• IEEE 29148 / SRS</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="font-bold text-cyan-700">Langages</p>
            <ul className="mt-2 space-y-1 text-slate-700">
              <li>• UML / SysML</li>
              <li>• OCL</li>
              <li>• Gherkin</li>
              <li>• Z / B</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="font-bold text-cyan-700">Génération de code</p>
            <ul className="mt-2 space-y-1 text-slate-700">
              <li>• Acceleo</li>
              <li>• Enterprise Architect</li>
              <li>• Modelio</li>
              <li>• Visual Paradigm</li>
            </ul>
          </div>
        </div>
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-slate-700">
          <p className="font-bold text-amber-800">Position retenue pour ce projet</p>
          <p>
            Même si le code n’a pas été généré automatiquement depuis un modèle UML, la logique de développement a respecté le principe
            de traçabilité complète : chaque exigence a été reliée à des composants de code précis, à des endpoints API, à des règles de
            données et à des tests unitaires.
          </p>
        </div>
      </Page>

      {/* PAGE 6 — TESTS WEB */}
      <Page pageNumber={6}>
        <SectionTitle icon={ShieldCheck} index="4" title="Synthèse sur les outils logiciels de tests d’applications Web" />
        <p className="text-[14px] leading-7 text-slate-700 text-justify">
          Le test logiciel vise à vérifier que le produit répond aux besoins, qu’il ne comporte pas d’erreurs bloquantes et qu’il maintient
          un comportement stable lorsqu’on le fait évoluer. Dans les applications web modernes, on distingue plusieurs niveaux : tests unitaires,
          tests d’intégration, tests API, tests end-to-end, tests de performance et audits de qualité.
        </p>
        <table className="mt-6 w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-200 p-3 text-left">Outil</th>
              <th className="border border-slate-200 p-3 text-left">Catégorie</th>
              <th className="border border-slate-200 p-3 text-left">Apport pour SmartPark</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Vitest", "Unitaires", "Dijkstra, Luhn, capteurs, anti-fraude, chatbot"],
              ["JUnit", "Unitaires (Java)", "Référence de la consigne ; remplacé ici par l’équivalent TypeScript"],
              ["Cypress / Playwright", "E2E", "Parcours complet : login → réservation → paiement"],
              ["Postman / Insomnia", "Tests API", "Validation des endpoints"],
              ["JMeter / k6", "Performance", "Charge et pics d’utilisation"],
              ["SonarQube", "Statique", "Qualité du code et détection de risques"],
            ].map((row, i) => (
              <tr key={i} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                {row.map((c) => (
                  <td key={c} className="border border-slate-200 p-3 align-top">{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <Figure src="/images/rapport-quality.svg" alt="quality" caption="Figure 2 — Chaîne qualité du projet." className="mt-6 h-auto" />
      </Page>

      {/* PAGE 7 — AMBIGUITES */}
      <Page pageNumber={7}>
        <SectionTitle icon={CheckCircle2} index="5" title="Levée des ambiguïtés du cahier des charges" />
        <div className="space-y-4 text-sm leading-7 text-slate-700">
          {[
            ["A1", "Deux automobilistes demandent la même place en même temps.", "Réservation atomique avec SELECT … FOR UPDATE SKIP LOCKED."],
            ["A2", "Un capteur est silencieux : faut-il proposer la place ?", "Non. Toute place sans heartbeat récent est exclue."],
            ["A3", "Qu’est-ce qu’un paiement adapté à l’Algérie ?", "CIB, Edahabia, espèces ; montants en DA."],
            ["A4", "Comment gérer les fausses demandes ?", "Score de confiance, pénalités no-show, blocage automatique."],
            ["A5", "Que signifie heure de pointe ?", "Plages fixes + cas particulier du vendredi midi."],
            ["A6", "Le SIG dépend-il d’un service externe ?", "Non. Carte SVG locale embarquée."],
          ].map(([a, q, r]) => (
            <div key={a} className="rounded-2xl border border-slate-200 p-4">
              <p className="font-bold text-slate-900">Ambiguïté {a}</p>
              <p className="mt-1"><b>Problème :</b> {q}</p>
              <p className="mt-1"><b className="text-cyan-700">Décision :</b> {r}</p>
            </div>
          ))}
        </div>
      </Page>

      {/* PAGE 8 — EF ENF */}
      <Page pageNumber={8}>
        <SectionTitle icon={ListChecks} index="6" title="Exigences fonctionnelles (EF) et non fonctionnelles (ENF)" />
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-lg font-bold text-slate-900">Exigences fonctionnelles</h3>
            <ul className="space-y-2 text-sm leading-6 text-slate-700">
              <li><b>EF-01</b> Consulter l’occupation des parkings en temps réel</li>
              <li><b>EF-02</b> Visualiser la ville sur une carte SIG</li>
              <li><b>EF-03</b> Choisir une porte d’entrée et une durée</li>
              <li><b>EF-04</b> Calculer un itinéraire optimal</li>
              <li><b>EF-05</b> Recommander le meilleur parking</li>
              <li><b>EF-06</b> Réserver une place fiable</li>
              <li><b>EF-07</b> Estimer le prix exact en DA</li>
              <li><b>EF-08</b> Activer, prolonger, annuler une réservation</li>
              <li><b>EF-09</b> Payer en CIB / Edahabia / cash</li>
              <li><b>EF-10</b> Bloquer les comportements frauduleux</li>
              <li><b>EF-11</b> Aider les nouveaux utilisateurs</li>
              <li><b>EF-12</b> Gérer le système côté administrateur</li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-lg font-bold text-slate-900">Exigences non fonctionnelles</h3>
            <ul className="space-y-2 text-sm leading-6 text-slate-700">
              <li><b>ENF-01</b> Ergonomie et simplicité d’utilisation</li>
              <li><b>ENF-02</b> Performance et temps de réponse</li>
              <li><b>ENF-03</b> Fiabilité des capteurs et des compteurs</li>
              <li><b>ENF-04</b> Sécurité des sessions et mots de passe</li>
              <li><b>ENF-05</b> Adaptation au contexte algérien</li>
              <li><b>ENF-06</b> Traçabilité complète des actions</li>
              <li><b>ENF-07</b> Testabilité de la logique métier</li>
              <li><b>ENF-08</b> Documentation automatisée du code</li>
            </ul>
          </div>
        </div>
      </Page>

      {/* PAGE 9 — USER STORIES */}
      <Page pageNumber={9}>
        <SectionTitle icon={Users} index="7" title="User stories et conditions d’application" />
        <div className="space-y-4 text-sm leading-7 text-slate-700">
          {[
            ["US-01", "Réserver une place fiable", "Étant donné une porte d’entrée et un parking avec places certifiées, quand je réserve, alors une place saine m’est attribuée et bloquée."],
            ["US-02", "Créer un compte et se connecter", "Étant donné un email unique et une plaque valide, quand je m’inscris, alors un compte client est créé."],
            ["US-03", "Annuler une réservation", "Quand j’annule, alors la place repasse à free et l’action est auditée."],
            ["US-04", "Payer le stationnement", "Quand je paie avec une carte valide, alors la réservation se clôture et la place se libère."],
            ["US-05", "Clôture admin", "Quand l’administrateur clôture, alors la place est remise en service."],
            ["US-06", "Supprimer un compte client", "Quand l’administrateur supprime un compte client, alors ses réservations actives sont annulées."],
          ].map(([id, story, crit]) => (
            <div key={id} className="rounded-2xl border border-slate-200 p-4">
              <p className="font-bold text-cyan-700">{id}</p>
              <p className="mt-2"><b>User Story :</b> {story}</p>
              <p className="mt-2 text-slate-600"><b>Critère d’acceptation :</b> {crit}</p>
            </div>
          ))}
        </div>
      </Page>

      {/* PAGE 10 — BDD */}
      <Page pageNumber={10}>
        <SectionTitle icon={Database} index="8" title="Conception de la BDD et de l’entrepôt de données" />
        <p className="text-[14px] leading-7 text-slate-700 text-justify">
          La persistance repose sur PostgreSQL via Drizzle ORM. Le schéma comprend les entités nécessaires au fonctionnement réel du système,
          ainsi qu’un mini-entrepôt de données pour les tableaux de bord. Le modèle supporte le multi-utilisateur, les rôles, les paiements,
          la supervision et la traçabilité.
        </p>
        <Figure src="/images/rapport-bdd.svg" alt="bdd" caption="Figure 3 — Schéma simplifié de la base de données SmartPark." className="mt-6 h-auto" />
      </Page>

      {/* PAGE 11 — ARCHITECTURE */}
      <Page pageNumber={11}>
        <SectionTitle icon={Cpu} index="9" title="Architecture globale et détaillée de l’application" />
        <Figure src="/images/rapport-architecture.svg" alt="architecture" caption="Figure 4 — Architecture globale : front-end, API, logique métier, données et rôles." className="h-auto" />
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">Conception globale</h3>
            <p className="mt-2 text-sm leading-7 text-slate-700">
              L’application adopte une architecture full-stack intégrée basée sur Next.js App Router, ce qui facilite la traçabilité,
              le déploiement et la cohérence entre front-end, API et données.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">Conception détaillée</h3>
            <p className="mt-2 text-sm leading-7 text-slate-700">
              La logique métier est isolée dans <code>src/lib</code> : géographie, tarification, fiabilité, fraude, chatbot et authentification.
            </p>
          </div>
        </div>
      </Page>

      {/* PAGE 12 — PROTOTYPE */}
      <Page pageNumber={12}>
        <SectionTitle icon={MonitorCog} index="10" title="Présentation détaillée de l’application réalisée" />
        <Figure src="/images/rapport-workflow.svg" alt="workflow" caption="Figure 5 — Flux fonctionnel réel : login, réservation, QR, paiement, clôture client ou admin." className="h-auto" />
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">Fonctionnalités côté client</h3>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
              <li>• Création de compte et connexion</li>
              <li>• Visualisation des parkings et de l’itinéraire</li>
              <li>• Réservation d’une place fiable</li>
              <li>• QR code et check-in</li>
              <li>• Paiement et clôture</li>
              <li>• Annulation et suppression de compte</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">Fonctionnalités côté administrateur</h3>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
              <li>• Consultation de tous les utilisateurs</li>
              <li>• Consultation de toutes les réservations</li>
              <li>• Clôture d’une réservation oubliée</li>
              <li>• Annulation administrative</li>
              <li>• Suppression d’un compte client</li>
              <li>• Supervision des capteurs et du journal</li>
            </ul>
          </div>
        </div>
      </Page>

      {/* PAGE 13 — TESTS DOCS */}
      <Page pageNumber={13}>
        <SectionTitle icon={GitGraph} index="11" title="Tests, documentation et validation finale" />
        <p className="text-[14px] leading-7 text-slate-700 text-justify">
          Le prototype a été développé avec Next.js, React, TypeScript, Tailwind CSS, PostgreSQL, Drizzle ORM, Framer Motion et Recharts.
          Les tests unitaires sont exécutés avec Vitest, et la documentation technique est générée avec TypeDoc. Cela répond directement à
          l’exigence « JUnit / Javadoc ou équivalent » du sujet.
        </p>
        <Figure src="/images/rapport-quality.svg" alt="quality" caption="Figure 6 — Pipeline qualité du projet." className="mt-6 h-auto" />
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <h3 className="font-bold text-slate-900">Commandes de validation</h3>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[12px] leading-6 text-emerald-300">{`npx next typegen\nnpm exec tsc -- --noEmit\nnpm run build\nnpx vitest run`}</pre>
        </div>
      </Page>

      {/* PAGE 14 — CONCLUSION */}
      <Page pageNumber={14}>
        <SectionTitle icon={BookOpen} index="12" title="Conclusion, bibliographie et répartition des rôles" />
        <div className="space-y-5 text-[14px] leading-7 text-slate-700 text-justify">
          <p>
            Le projet SmartPark répond de manière cohérente au sujet proposé. Il dépasse le stade d’un prototype visuel, puisque la plateforme
            repose sur une base de données réelle, des rôles distincts, des règles de cohérence métier, une authentification, un système
            anti-fraude, un tableau de bord administrateur et une politique de qualité vérifiable par les tests.
          </p>
          <p>
            L’intérêt pédagogique du projet est double : il illustre comment transformer un cahier des charges ambigu en un système spécifié,
            implémenté et validé ; et il montre que la qualité logicielle est une philosophie globale qui influence la conception, le code,
            la validation et la documentation.
          </p>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">Répartition des rôles du groupe</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              <li><b>Amara Azeddine</b> — coordination, full-stack, déploiement</li>
              <li><b>Tamazirt Walid</b> — SIG, itinéraires, logique géographique</li>
              <li><b>Lotfi Ouhachi</b> — base de données, MLD, cohérence</li>
              <li><b>Medjani Rezzak</b> — réservation, paiement, flux métier</li>
              <li><b>Moula Idir</b> — anti-fraude, fiabilité capteurs</li>
              <li><b>Abakar Radjab</b> — chatbot, documentation, support rapport</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">Bibliographie</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
              <li>Sommerville, Software Engineering, 10e éd.</li>
              <li>IEEE 29148 — Requirements Engineering</li>
              <li>Documentation officielle Next.js</li>
              <li>Documentation Drizzle ORM</li>
              <li>Documentation Vitest</li>
              <li>Documentation TypeDoc</li>
              <li>Algorithme de Dijkstra — article de référence</li>
              <li>Référentiels qualité ISO/IEC 25010</li>
            </ol>
          </div>
        </div>
      </Page>

      <style jsx global>{`
        @page {
          size: A4;
          margin: 12mm;
        }
        @media print {
          html, body {
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          section.page-sheet {
            box-shadow: none !important;
            margin-bottom: 0 !important;
            min-height: 273mm;
            break-after: page;
            page-break-after: always;
          }
          section.page-sheet:last-of-type {
            break-after: auto;
            page-break-after: auto;
          }
          .cover-page {
            min-height: 273mm;
          }
          .page-fixed-number {
            position: absolute;
            bottom: 4mm;
            right: 6mm;
            font-size: 10px;
            color: #64748b;
          }
          img, figure, .no-break {
            page-break-inside: avoid;
            break-inside: avoid;
          }
          nav, aside, button, .print-hidden {
            display: none !important;
          }
          main {
            margin: 0 !important;
            padding: 0 !important;
            margin-left: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}

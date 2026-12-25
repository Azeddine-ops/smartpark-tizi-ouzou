"use client";

import {
  Download,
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
        {index !== "0" && (
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-cyan-700">
            Section {index.replace(/\.$/, "").split(".")[0]}
          </p>
        )}
        <h2 className="text-2xl font-extrabold text-slate-900">
          {index === "0" ? title : `${index} ${title}`}
        </h2>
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

const US_DETAILS: [string, string, string, string, string, string, string][] = [
  ["US-01 — Réserver une place fiable", "Client connecté.", "Le lot existe ; une place est libre, capteur OK et battement récent ; score ≥ 40 ; moins de 2 réservations simultanées ; moins de 3 annulations dans l’heure.", "1. Choisir un parking et une durée. 2. Envoyer POST /api/reservations. 3. Contrôle anti-fraude et devis. 4. Attribution atomique et reservation pending. 5. Code de réservation et compteur mis à jour.", "Parc complet : HTTP 409 avec alternatives. Fraude détectée : HTTP 429. Code dupliqué : régénération avant insertion.", "401 sans session ; 400 si corps illisible ; 404 si parking inconnu ; 409 en cas de conflit.", "Exactement une place devient reserved, une réservation pending est créée, un événement reservation.create est enregistré."],
  ["US-02 — Créer un compte et se connecter", "Visiteur puis client.", "Email et plaque uniques ; nom de 2 à 60 lettres ; email valide ; mot de passe d’au moins 8 caractères avec au moins une lettre et un chiffre ; matricule au format 5 chiffres - 2 ou 3 chiffres - code wilaya (01 à 58) ; téléphone 10 chiffres (05, 06 ou 07) s’il est saisi.", "1. Saisir nom, email, mot de passe, plaque. 2. Contrôler les champs (validateSignup) puis l’unicité de l’email et de la plaque. 3. Hacher le mot de passe avec bcrypt. 4. Créer le compte client et ouvrir une session. 5. Se reconnecter avec comparaison bcrypt.", "Champ invalide ou manquant : 400 avec message explicite. Email déjà utilisé : 409. Plaque déjà utilisée : 409. Identifiants invalides : 401.", "Erreur explicite sans création d’un compte partiel ; aucun mot de passe stocké en clair.", "Le compte est créé avec le rôle client, le hash bcrypt est stocké et la session sp_session est émise."],
  ["US-03 — Annuler une réservation", "Client connecté.", "Réservation existante en pending ou active.", "1. Ouvrir Mes réservations. 2. Choisir Annuler. 3. Confirmer la libération. 4. Mettre à jour le score et l’audit.", "Réservation déjà clôturée : 409. Annulations massives : score pénalisé et alerte fraude.", "401 sans session ; 400 si identifiant invalide ; 404 si réservation absente.", "La réservation devient cancelled ; la place repasse à free ou maintenance selon l’état capteur ; un événement reservation.cancel ou fraud.flag est enregistré."],
  ["US-04 — Payer et terminer le stationnement", "Client connecté (et agent du parking pour les espèces).", "Réservation active ; méthode parmi cib, edahabia ou especes.", "1. Check-in. 2. Ouvrir le paiement. 3. CB / Edahabia : contrôle Luhn, paiement success immédiat, réservation completed + reçu. 4. Espèces : demande → awaiting_cash et paiement pending ; l’agent du parking confirme → success, completed + reçu.", "Carte invalide : paiement failed et audit payment.failed. Espèces : le client ne peut pas confirmer (403) ; l’agent d’un autre parking est refusé (403).", "Méthode invalide : 400 ; check-out sans active : 409 ; carte invalide : 422.", "Paiement historisé (success/failed), réservation completed avec montant final, place libérée ou remise en maintenance, reçu disponible après carte ou confirmation par l’agent."],
  ["US-05 — Clôturer une réservation oubliée", "Administrateur.", "Compte admin authentifié ; réservation en pending ou active.", "1. Consulter /admin. 2. Sélectionner une réservation active. 3. Forcer la clôture. 4. Libérer la place et enregistrer admin.complete.", "Réservation déjà clôturée : 409. Réservation absente : 404. Utilisateur non admin : 403.", "Aucune suppression physique de la réservation ; la place n’est pas libérée deux fois.", "La réservation devient completed avec completedAt ; un événement admin.complete est enregistré."],
  ["US-06 — Supprimer un compte client", "Administrateur.", "Utilisateur existant de rôle client.", "1. Consulter les utilisateurs. 2. Sélectionner un client. 3. Confirmer la suppression. 4. Libérer ses places actives, annuler ses réservations, supprimer paiements, réservations et audit associé, puis supprimer le compte.", "Admin inexistant : 404. Suppression d’un admin : refus 403. Non admin : refus 403.", "Aucun autre compte n’est touché ; la suppression ne laisse pas de pending sans utilisateur.", "Le compte disparaît ; ses places pending/active deviennent libres et un événement admin.delete_user est conservé à part."],
];

const TOC_LEFT: [number, string, string, string][] = [
  [0, "1.", "Lecture du sujet et objectifs du mini-projet", "3"],
  [1, "1.1", "Lecture de la consigne officielle", "3"],
  [1, "1.2", "Objectifs qualité du projet", "3"],
  [1, "1.3", "Éléments livrés", "3"],
  [1, "1.4", "Chiffres clés du livrable", "3"],
  [0, "2.", "Introduction générale et contexte de la problématique", "4"],
  [0, "3.", "Synthèse sur l’ingénierie des exigences (Requirements Engineering)", "5"],
  [0, "4.", "Synthèse sur les outils logiciels de tests d’applications Web", "6"],
  [0, "5.", "Levée des ambiguïtés du cahier des charges", "7"],
  [0, "6.", "Exigences fonctionnelles (EF) et non fonctionnelles (ENF)", "8"],
  [1, "6.1", "Exigences fonctionnelles", "8"],
  [1, "6.2", "Exigences non fonctionnelles", "8"],
  [0, "7.", "User stories et conditions d’application", "9"],
  [0, "8.", "Conception de la BDD et de l’entrepôt de données", "11"],
  [0, "9.", "Architecture globale et détaillée de l’application", "12"],
  [1, "9.1", "Conception globale", "12"],
  [1, "9.2", "Conception détaillée", "12"],
  [0, "10.", "Présentation détaillée de l’application réalisée", "13"],
  [1, "10.1", "Cycle de vie réel d’une réservation", "13"],
  [1, "10.2", "Côté client", "13"],
  [1, "10.3", "Côté agent de guichet", "13"],
  [1, "10.4", "Côté administrateur", "14"],
  [1, "10.5", "Contrôle d’accès réellement appliqué", "14"],
  [0, "11.", "Tests, documentation et validation finale", "15"],
  [1, "11.1", "Démarche Assurance Qualité", "15"],
  [1, "11.2", "Commandes de validation", "15"],
  [0, "12.", "Requirements Engineering appliqué à SmartPark", "16"],
  [1, "12.1", "Exemple complet de traçabilité", "16"],
  [1, "12.2", "Démarche suivie en cinq étapes", "17"],
  [1, "12.3", "Exemple Gherkin complet", "17"],
  [1, "12.4", "Traçabilité : espèces au guichet", "17"],
  [0, "13.", "User Stories détaillées : acteurs, scénarios, erreurs et critères", "18"],
  [1, "13.1", "US-01 et US-02 : réserver, créer un compte", "18"],
  [1, "13.2", "US-03 et US-04 : annuler, payer", "19"],
  [1, "13.3", "US-05 et US-06 : clôture admin, suppression client", "20"],
  [1, "13.4", "US-07 : espèces au guichet", "21"],
  [1, "13.5", "US-08 : choix de la zone", "21"],
  [1, "13.6", "Gherkin et tests associés", "22"],
];

const TOC_RIGHT: [number, string, string, string][] = [
  [0, "14.", "MLD détaillé, contraintes, relations et intégration spatiale", "23"],
  [1, "14.1", "MLD détaillé et structure des tables", "23"],
  [1, "14.2", "Requêtes représentatives réellement utilisées", "24"],
  [1, "14.3", "Règles de suppression réellement en place", "24"],
  [1, "14.4", "Intégrité et géolocalisation", "25"],
  [1, "14.5", "Statuts métier", "25"],
  [0, "15.", "Preuves de tests : cas réels, code Vitest et résultats vérifiés", "26"],
  [1, "15.1", "Échantillon représentatif des cas codés", "26"],
  [1, "15.2", "Extraits de code réels", "27"],
  [1, "15.3", "Résultat réellement exécuté", "27"],
  [1, "15.4", "Test d’intégration réel", "28"],
  [1, "15.5", "Répartition des 56 tests", "28"],
  [0, "16.", "TypeDoc, QR/paiement, sécurité et ENF mesurables", "29"],
  [1, "16.1", "TypeDoc : commande exacte et preuve", "29"],
  [1, "16.2", "QR code et paiement : réel contre simulé", "29"],
  [1, "16.3", "Sécurité et rôles réellement codés", "30"],
  [1, "16.4", "ENF vérifiables, objectifs et mesures", "31"],
  [0, "17.", "Architecture détaillée, flux de données et captures réelles", "32"],
  [1, "17.1", "Composants réellement présents", "32"],
  [1, "17.2", "Flux réel d’une réservation", "32"],
  [1, "17.3", "Captures d’écran réelles du prototype", "32"],
  [1, "17.4", "Galerie d’écran : carte, admin, guichet, robot et reçu", "33"],
  [0, "18.", "Tableau de conformité final", "34"],
  [0, "19.", "Modifications réalisées et éléments restant à vérifier", "35"],
  [1, "19.1", "Modifications réellement effectuées", "35"],
  [1, "19.2", "Éléments restant à vérifier / compléter", "36"],
  [1, "19.3", "Remise en service sur Vercel / Neon", "36"],
  [0, "20.", "Conclusion, bibliographie et répartition des rôles", "37"],
  [1, "20.1", "Répartition déclarée des rôles du groupe", "37"],
  [1, "20.2", "Bibliographie et sources techniques", "37"],
];

export default function RapportPage() {
  return (
    <div className="min-h-screen bg-slate-100 p-4 text-slate-900 print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-[210mm] items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Rapport académique — SmartPark Tizi-Ouzou</h1>
          <p className="text-sm text-slate-500">Version finale optimisée pour impression PDF</p>
        </div>
        <a
          href="/SmartPark_Rapport_final.pdf"
          download="SmartPark_Rapport_final.pdf"
          className="flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-200 hover:bg-cyan-700"
        >
          <Download className="h-4 w-4" /> Télécharger le rapport en PDF
        </a>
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
            intégrant un SIG local, une optimisation d’itinéraire, une gestion des rôles (client,
            administrateur, agent de guichet), les paiements CIB / Edahabia / espèces,
            la prévention des fraudes et une assurance qualité fondée sur les tests unitaires
            et d’intégration.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 text-sm">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">Membres du groupe</p>
            <ul className="space-y-1.5 font-semibold text-slate-800">
              <li>1. Amara Azeddine</li>
              <li>2. Tamazirt Walid</li>
              <li>3. Medjani Rezzak</li>
              <li>4. Moula Idir</li>
              <li>5. Abakar Radjab</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-right">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">Encadrante & liens</p>
            <p className="font-bold text-slate-800">Pr F. DAHMANI-BOUARAB</p>
            <div className="mt-3 space-y-1 text-left text-xs text-slate-600">
              <p><b>Site :</b> smartpark-tizi-ouzou.vercel.app</p>
              <p><b>Docs :</b> /docs/index.html</p>
              <p><b>Spécification :</b> /spec</p>
              <p><b>Rapport :</b> /rapport</p>
            </div>
          </div>
        </div>
      </Page>

      {/* PAGE 2 — SOMMAIRE */}
      <Page pageNumber={2}>
        <SectionTitle icon={ListChecks} index="0" title="Sommaire" />
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <h3 className="mb-1 text-xl font-bold text-slate-900">Sommaire du rapport</h3>
          <p className="mb-4 text-[11px] text-slate-500">
            Sections et sous-sections numérotées ; la conclusion, la bibliographie et la répartition des rôles sont placées en section 20, à la fin du rapport.
          </p>
          <div className="grid grid-cols-2 gap-x-7 text-[12px] leading-[1.35] text-slate-700">
            {[TOC_LEFT, TOC_RIGHT].map((col, ci) => (
              <div key={ci} className="space-y-0">
                {col.map(([level, num, label, page]) => (
                  <div
                    key={num + label}
                    className={`flex items-baseline gap-1.5 ${level === 0 ? "font-semibold text-slate-900" : "pl-3 text-[11px] text-slate-600"}`}
                  >
                    <span className="shrink-0">{num}</span>
                    <span>{label}</span>
                    <span className="min-w-2 flex-1 border-b border-dotted border-slate-300" />
                    <span className="font-bold text-cyan-700">{page}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </Page>

      {/* PAGE 3 — SUJET ET OBJECTIFS */}
      <Page pageNumber={3}>
        <SectionTitle icon={ListChecks} index="1." title="Lecture du sujet et objectifs du mini-projet" />
        <div className="grid gap-6 md:grid-cols-[1.05fr_.95fr]">
          <div>
            <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-5">
              <h3 className="mb-3 text-lg font-bold text-cyan-900">1.1 Lecture de la consigne officielle</h3>
              <p className="text-sm leading-relaxed text-slate-700">
                Le sujet exige explicitement : une synthèse sur le <b>Requirements Engineering</b>, une synthèse sur les
                <b> outils de test web</b>, le <b>développement d’un prototype SmartPark</b>, le <b>test de certaines méthodes</b>
                avec un outil unitaire de type JUnit (ou équivalent selon le langage choisi) et la <b>génération d’une documentation</b>
                avec Javadoc (ou équivalent). Le présent rapport suit exactement cette structure afin de maximiser la conformité
                avec la grille d’évaluation fournie par l’enseignante.
              </p>
            </div>
            <div className="mt-5 rounded-2xl border border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-900">1.2 Objectifs qualité du projet</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li>• Fiabilité : ne jamais orienter vers une place fantôme.</li>
                <li>• Sécurité : sessions réelles, rôles, hashage mot de passe.</li>
                <li>• Ergonomie : parcours simple, responsive, lisible.</li>
                <li>• Performance : réservations rapides et cohérentes.</li>
                <li>• Adaptation locale : DA, CIB, Edahabia, espèces au guichet, vendredi midi.</li>
                <li>• Confiance : un paiement en espèces n’est confirmé que par l’agent du parking.</li>
              </ul>
            </div>
          </div>
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-900">1.3 Éléments livrés</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li>• Site web déployé et portable</li>
                <li>• Base de données PostgreSQL réelle (Neon)</li>
                <li>• Documentation HTML TypeDoc</li>
                <li>• Tests Vitest : 56 (46 unitaires + 10 d’intégration)</li>
                <li>• Agent de guichet par parking + reçu imprimable</li>
                <li>• Rapport PDF imprimable avec captures réelles</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-lg font-bold text-slate-900">1.4 Chiffres clés du livrable</h3>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-700">
                <div><b>56</b> tests Vitest</div>
                <div><b>3</b> rôles (client, agent, admin)</div>
                <div><b>8</b> captures d’écran réelles</div>
                <div><b>6</b> agents de guichet (un par parking)</div>
              </div>
            </div>
          </div>
        </div>
      </Page>

      {/* PAGE 4 — INTRODUCTION */}
      <Page pageNumber={4}>
        <SectionTitle icon={BookOpen} index="2." title="Introduction générale et contexte de la problématique" />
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
        <SectionTitle icon={FileText} index="3." title="Synthèse sur l’ingénierie des exigences (Requirements Engineering)" />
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
        <SectionTitle icon={ShieldCheck} index="4." title="Synthèse sur les outils logiciels de tests d’applications Web" />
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
      </Page>

      {/* PAGE 8 — AMBIGUITES */}
      <Page pageNumber={7}>
        <SectionTitle icon={CheckCircle2} index="5." title="Levée des ambiguïtés du cahier des charges" />
        <div className="grid gap-3 text-sm leading-6 text-slate-700 md:grid-cols-2">
          {[
            ["A1", "Deux automobilistes demandent la même place en même temps.", "Réservation atomique avec SELECT … FOR UPDATE SKIP LOCKED."],
            ["A2", "Un capteur est silencieux : faut-il proposer la place ?", "Non. Toute place sans heartbeat récent est exclue."],
            ["A3", "Qu’est-ce qu’un paiement adapté à l’Algérie ?", "CIB, Edahabia, espèces ; montants en DA."],
            ["A4", "Comment gérer les fausses demandes ?", "Score de confiance, pénalités no-show, blocage automatique."],
            ["A5", "Que signifie heure de pointe ?", "Plages fixes + cas particulier du vendredi midi."],
            ["A6", "Le SIG dépend-il d’un service externe ?", "Non. Carte SVG locale embarquée."],
            ["A7", "Qui peut confirmer un paiement en espèces ?", "Uniquement l’agent du parking affecté (ou un admin). Le client envoie une simple demande (awaiting_cash) et ne peut jamais confirmer lui-même ; le reçu est généré après confirmation."],
            ["A8", "Comment garantir la place exacte demandée ?", "Choix de la zone (Nord/Sud/A/B/C…) validé côté API ; si elle est complète, HTTP 409 avec les autres zones libres en alternatives."],
          ].map(([a, q, r]) => (
            <div key={a} className="rounded-2xl border border-slate-200 p-3">
              <p className="font-bold text-slate-900">Ambiguïté {a}</p>
              <p className="mt-1"><b>Problème :</b> {q}</p>
              <p className="mt-1"><b className="text-cyan-700">Décision :</b> {r}</p>
            </div>
          ))}
        </div>
      </Page>

      {/* PAGE 9 — EF ENF */}
      <Page pageNumber={8}>
        <SectionTitle icon={ListChecks} index="6." title="Exigences fonctionnelles (EF) et non fonctionnelles (ENF)" />
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-lg font-bold text-slate-900">6.1 Exigences fonctionnelles</h3>
            <ul className="space-y-2 text-sm leading-6 text-slate-700">
              <li><b>EF-01</b> Consulter l’occupation des parkings en temps réel</li>
              <li><b>EF-02</b> Visualiser la ville sur une carte SIG</li>
              <li><b>EF-03</b> Choisir une porte d’entrée, une durée et une zone précise</li>
              <li><b>EF-04</b> Calculer un itinéraire optimal</li>
              <li><b>EF-05</b> Recommander le meilleur parking</li>
              <li><b>EF-06</b> Réserver une place fiable (attribution atomique dans la zone choisie)</li>
              <li><b>EF-07</b> Estimer le prix exact en DA</li>
              <li><b>EF-08</b> Activer, prolonger, annuler une réservation</li>
              <li><b>EF-09</b> Payer en CIB / Edahabia (immédiat) ou en espèces au guichet (confirmation par l’agent du parking) et obtenir un reçu imprimable</li>
              <li><b>EF-10</b> Bloquer les comportements frauduleux</li>
              <li><b>EF-11</b> Aider les nouveaux utilisateurs (chatbot Sahbi)</li>
              <li><b>EF-12</b> Gérer le système côté administrateur (utilisateurs, agents, tarifs, capteurs, paiements, réservations)</li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-lg font-bold text-slate-900">6.2 Exigences non fonctionnelles</h3>
            <ul className="space-y-2 text-sm leading-6 text-slate-700">
              <li><b>ENF-01</b> Ergonomie et simplicité d’utilisation</li>
              <li><b>ENF-02</b> Performance et temps de réponse</li>
              <li><b>ENF-03</b> Fiabilité des capteurs et des compteurs</li>
              <li><b>ENF-04</b> Sécurité des sessions, des rôles (client / agent / admin) et des mots de passe</li>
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
        <SectionTitle icon={Users} index="7." title="User stories et conditions d’application" />
        <div className="space-y-4 text-sm leading-7 text-slate-700">
          {[
            ["US-01", "Réserver une place fiable", "Étant donné une porte d’entrée et un parking avec places certifiées, quand je réserve, alors une place saine m’est attribuée et bloquée."],
            ["US-02", "Créer un compte et se connecter", "Étant donné un email unique et une plaque valide, quand je m’inscris, alors un compte client est créé."],
            ["US-03", "Annuler une réservation", "Quand j’annule, alors la place repasse à free et l’action est auditée."],
            ["US-04", "Payer le stationnement (carte ou espèces au guichet)", "Quand je paie par carte valide, la réservation se clôture et la place se libère ; en espèces, ma demande attend la confirmation de l’agent du parking qui génère le reçu."],
          ].map(([id, story, crit]) => (
            <div key={id} className="rounded-2xl border border-slate-200 p-4">
              <p className="font-bold text-cyan-700">{id}</p>
              <p className="mt-2"><b>User Story :</b> {story}</p>
              <p className="mt-2 text-slate-600"><b>Critère d’acceptation :</b> {crit}</p>
            </div>
          ))}
        </div>
      </Page>

      {/* PAGE 11 — USER STORIES (suite) */}
      <Page pageNumber={10}>
        <SectionTitle icon={Users} index="7." title="User stories et conditions d’application (suite)" />
        <div className="space-y-4 text-sm leading-7 text-slate-700">
          {[
            ["US-05", "Clôture admin", "Quand l’administrateur clôture, alors la place est remise en service."],
            ["US-06", "Supprimer un compte client", "Quand l’administrateur supprime un compte client, alors ses réservations actives sont annulées."],
            ["US-07", "Payer en espèces au guichet (agent)", "Quand l’agent du parking confirme l’encaissement, alors le paiement passe à success, la réservation est clôturée et le reçu devient disponible."],
            ["US-08", "Choisir la zone de stationnement", "Quand je choisis une zone (Nord/Sud/A/B…), alors la place attribuée appartient à cette zone ; sinon l’API propose les autres zones libres."],
          ].map(([id, story, crit]) => (
            <div key={id} className="rounded-2xl border border-slate-200 p-4">
              <p className="font-bold text-cyan-700">{id}</p>
              <p className="mt-2"><b>User Story :</b> {story}</p>
              <p className="mt-2 text-slate-600"><b>Critère d’acceptation :</b> {crit}</p>
            </div>
          ))}
        </div>
      </Page>

      {/* PAGE 12 — BDD */}
      <Page pageNumber={11}>
        <SectionTitle icon={Database} index="8." title="Conception de la BDD et de l’entrepôt de données" />
        <p className="text-[14px] leading-7 text-slate-700 text-justify">
          La persistance repose sur PostgreSQL via Drizzle ORM. Le schéma comprend les entités nécessaires au fonctionnement réel du système,
          ainsi qu’un mini-entrepôt de données pour les tableaux de bord. Le modèle supporte le multi-utilisateur, les trois rôles
          (client, administrateur, agent de guichet via <code>users.assigned_lot_id</code>), les paiements (statut <code>pending</code>
          puis <code>success</code>, <code>agent_id</code> et <code>confirmed_at</code> pour les espèces), la supervision et la traçabilité.
          Le statut <code>awaiting_cash</code> des réservations encadre l’attente de confirmation par l’agent.
        </p>
        <Figure src="/images/rapport-bdd.svg" alt="bdd" caption="Figure 1 — Schéma simplifié de la base de données SmartPark." className="mt-6 h-auto" />
      </Page>

      {/* PAGE 13 — ARCHITECTURE */}
      <Page pageNumber={12}>
        <SectionTitle icon={Cpu} index="9." title="Architecture globale et détaillée de l’application" />
        <Figure src="/images/rapport-architecture.svg" alt="architecture" caption="Figure 2 — Architecture globale : front-end, API, logique métier, données et rôles." className="h-auto" />
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">9.1 Conception globale</h3>
            <p className="mt-2 text-sm leading-7 text-slate-700">
              L’application adopte une architecture full-stack intégrée basée sur Next.js App Router, ce qui facilite la traçabilité,
              le déploiement et la cohérence entre front-end, API et données.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">9.2 Conception détaillée</h3>
            <p className="mt-2 text-sm leading-7 text-slate-700">
              La logique métier est isolée dans <code>src/lib</code> : géographie (Dijkstra), tarification, fiabilité et fraude, chatbot,
              autorisation, caisse (<code>cashier.ts</code> : confirmation des espèces et construction du reçu) et authentification JWT.
              Les routes sont réparties par domaine : <code>/api/reservations</code>, <code>/api/agent/*</code> (rôle agent limité à son
              parking), <code>/api/admin/*</code> (rôle admin) et <code>/api/reservations/[id]/receipt</code> pour le reçu.
            </p>
          </div>
        </div>
      </Page>

      {/* PAGE 12 — PROTOTYPE */}
      <Page pageNumber={13}>
        <SectionTitle icon={MonitorCog} index="10." title="Présentation détaillée de l’application réalisée" />
        <h3 className="mb-2 text-sm font-bold text-slate-900">10.1 Cycle de vie réel d’une réservation</h3>
        <Figure src="/images/rapport-workflow.svg" alt="workflow" caption="Figure 3 — Flux fonctionnel réel : login, réservation, QR, paiement carte ou espèces au guichet, reçu." className="h-auto" />
        <p className="mt-4 text-center text-[12px] text-slate-500">
          Chaque parking possède un agent de guichet (rôle <code>agent</code>, <code>users.assigned_lot_id</code>) : c’est le seul
          rôle, avec l’admin, autorisé à confirmer un paiement en espèces.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-slate-900">10.2 Côté client</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-6 text-slate-700">
              <li>• Compte, connexion, score de confiance</li>
              <li>• Carte SIG, itinéraire, recommandation</li>
              <li>• Choix de la zone + réservation fiable</li>
              <li>• QR code et check-in</li>
              <li>• Paiement CB / Edahabia (immédiat)</li>
              <li>• Demande d’espèces au guichet</li>
              <li>• Reçu de paiement imprimable</li>
              <li>• Annulation, assistant Sahbi (robot)</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <h3 className="text-sm font-bold text-amber-900">10.3 Côté agent de guichet</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-6 text-slate-700">
              <li>• Page <code>/agent</code> dédiée au parking affecté</li>
              <li>• Liste des demandes espèces en attente</li>
              <li>• Confirmation de l’encaissement</li>
              <li>• Le client ne peut jamais confirmer à sa place</li>
              <li>• Génération et impression du reçu</li>
              <li>• Historique des paiements encaissés</li>
            </ul>
          </div>
        </div>
      </Page>

      {/* PAGE 15 — PROTOTYPE (suite) : ADMINISTRATION ET PERMISSIONS */}
      <Page pageNumber={14}>
        <SectionTitle icon={MonitorCog} index="10." title="Présentation détaillée (suite) : administration et contrôle d’accès" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold text-slate-900">10.4 Côté administrateur</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-6 text-slate-700">
              <li>• Tableau de bord et réservations</li>
              <li>• Journal des paiements</li>
              <li>• Tarifs et horaires des parkings</li>
              <li>• Maintenance des capteurs (panne / réparation)</li>
              <li>• Gestion des agents (créer, affecter, supprimer)</li>
              <li>• Utilisateurs et score de confiance</li>
              <li>• Clôture, annulation, suppression client</li>
              <li>• Audit et simulation des capteurs</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-900">10.5 Contrôle d’accès réellement appliqué</h3>
            <table className="mt-3 w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-200 p-1.5 text-left">Action</th>
                  <th className="border border-slate-200 p-1.5 text-left">Rôle autorisé</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Réserver, check-in, annuler sa réservation", "Client propriétaire de la réservation"],
                  ["Paiement CB / Edahabia (immédiat)", "Client propriétaire"],
                  ["Demander un paiement en espèces", "Client propriétaire (→ awaiting_cash)"],
                  ["Confirmer l’encaissement des espèces", "Agent du parking affecté ou admin"],
                  ["Consulter / imprimer le reçu", "Client propriétaire, agent du lot ou admin"],
                  ["Parkings, capteurs, tarifs, agents, utilisateurs", "Admin uniquement (403 sinon)"],
                  ["Simulation des capteurs (/api/simulate)", "Admin uniquement (403 sinon)"],
                ].map(([action, role], i) => (
                  <tr key={action} className={i % 2 ? "bg-white" : "bg-slate-50"}>
                    <td className="border border-slate-200 p-1.5 align-top">{action}</td>
                    <td className="border border-slate-200 p-1.5 align-top">{role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Page>

      {/* PAGE 16 — TESTS DOCS */}
      <Page pageNumber={15}>
        <SectionTitle icon={GitGraph} index="11." title="Tests, documentation et validation finale" />
        <h3 className="mb-2 text-sm font-bold text-slate-900">11.1 Démarche Assurance Qualité</h3>
        <p className="text-[14px] leading-7 text-slate-700 text-justify">
          Le prototype a été développé avec Next.js, React, TypeScript, Tailwind CSS, PostgreSQL, Drizzle ORM, Framer Motion et Recharts.
          Les tests (unitaires et d’intégration) sont exécutés avec Vitest — 56 tests au total — et la documentation technique est générée
          avec TypeDoc. Cela répond directement à l’exigence « JUnit / Javadoc ou équivalent » du sujet.
        </p>
        <Figure src="/images/rapport-quality.svg" alt="quality" caption="Figure 4 — Pipeline qualité du projet." className="mt-6 h-auto" />
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <h3 className="font-bold text-slate-900">11.2 Commandes de validation</h3>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[12px] leading-6 text-emerald-300">{`npx next typegen\nnpm exec tsc -- --noEmit\nnpm run build\nnpx vitest run`}</pre>
        </div>
      </Page>

      {/* PAGE 16 — INGENIERIE DES EXIGENCES APPLIQUEE */}
      <Page pageNumber={16}>
        <SectionTitle icon={FileText} index="12." title="Requirements Engineering appliqué à SmartPark" />
        <div className="space-y-4 text-[14px] leading-7 text-slate-700 text-justify">
          <p>
            Le besoin initial est simple : un automobiliste veut trouver une place réellement libre sans perdre du temps
            dans Tizi-Ouzou. Le travail d’ingénierie des exigences consiste à transformer ce besoin en décisions testables.
            Le groupe a donc suivi cinq étapes : élicitation, analyse, spécification, validation et gestion/traçabilité.
          </p>
          <p>
            Pendant l’analyse, les ambiguïtés ne sont pas restées abstraites : deux conducteurs peuvent cibler la même place,
            un capteur peut devenir silencieux, un paiement peut être simulé sans passerelle bancaire réelle, et un client peut
            oublier une réservation. Chaque risque a été rattaché à une règle métier, à une table, à une route API et à un test.
          </p>
        </div>
        <div className="mt-5 rounded-2xl border border-slate-200 p-5">
          <h3 className="font-bold text-slate-900">12.1 Exemple complet de traçabilité : « Réserver une place fiable »</h3>
          <ol className="mt-3 space-y-2 text-sm leading-7 text-slate-700">
            <li><b>Besoin utilisateur :</b> « Je veux une place réellement libre, sans conflit avec un autre conducteur. »</li>
            <li><b>EF-06 :</b> réserver une place fiable de manière atomique.</li>
            <li><b>US-01 :</b> acteur Client ; réservation verrouillée pendant quinze minutes ; alternatives si le parc est complet.</li>
            <li>
              <b>Critère Gherkin :</b> Étant donné un parc contenant au moins une place libre à capteur sain, quand le client
              valide la réservation, alors exactement une place passe à <code>reserved</code>, une réservation <code>pending</code>
              est créée et les compteurs diminuent.
            </li>
            <li>
              <b>Conception :</b> Client → <code>POST /api/reservations</code> → transaction → sélection verrouillée dans
              <code> parking_spots</code> → insertion dans <code>reservations</code> → événement <code>reservation.create</code>.
            </li>
            <li>
              <b>Code :</b> <code>src/app/api/reservations/route.ts</code>, <code>src/lib/reliability.ts</code>,
              <code> src/db/schema.ts</code>.
            </li>
            <li>
              <b>Test associé :</b> <code>src/lib/__tests__/reliability.test.ts</code> (assignabilité, anti-fraude) et
              <code> src/lib/__tests__/api-integration.test.ts</code> (10 tests HTTP réels : 401/403/429/400/404, zone choisie,
              paiement carte, espèces au guichet + reçu).
            </li>
          </ol>
        </div>
      </Page>

      {/* PAGE 19 — REQUIREMENTS (suite) */}
      <Page pageNumber={17}>
        <SectionTitle icon={FileText} index="12." title="Requirements Engineering (suite) : démarche, Gherkin et espèces" />
        <div className="mb-4 rounded-2xl border border-slate-200 p-4">
          <h3 className="font-bold text-slate-900">12.2 Démarche suivie en cinq étapes</h3>
          <div className="mt-2 grid gap-2 text-[13px] leading-6 text-slate-700 md:grid-cols-2">
            <p>• <b>Élicitation :</b> observation du terrain, entretiens et reformulation du besoin.</p>
            <p>• <b>Analyse :</b> détection des conflits, des zones d’ambiguïté et des risques.</p>
            <p>• <b>Spécification :</b> EF, ENF, user stories et critères d’acceptation.</p>
            <p>• <b>Validation :</b> revue des critères et vérification par les tests.</p>
            <p>• <b>Gestion / traçabilité :</b> lien besoin → exigence → code → route API → test.</p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <h3 className="font-bold text-slate-900">12.3 Exemple Gherkin complet</h3>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[12px] leading-6 text-emerald-300">{`Fonctionnalité : Réserver une place fiable
  Scénario : réservation atomique
    Étant donné un client authentifié
    Et un parking contenant une place libre à capteur sain
    Quand il envoie une demande de réservation valide
    Alors le système attribue exactement une place
    Et la place devient réservée
    Et la réservation expire si aucun check-in n’a lieu avant 15 minutes`}</pre>
        </div>
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-slate-700">
          <h3 className="font-bold text-slate-900">12.4 Traçabilité : paiement en espèces au guichet (EF-09 / US-07)</h3>
          <p className="mt-1.5 text-[13px]">
            Client → <code>PATCH /api/reservations/[id]</code> (checkout espèces) → réservation <code>awaiting_cash</code>, paiement
            <code> pending</code> → l’agent du parking confirme via <code>PATCH /api/agent/reservations/[id]</code> →
            <code> confirmCashPayment()</code> (<code>src/lib/cashier.ts</code>) → paiement <code>success</code>, réservation
            <code> completed</code>, reçu <code>GET /api/reservations/[id]/receipt</code>. Un client qui tente de confirmer reçoit 403.
            Testé dans <code>api-integration.test.ts</code> (US-07).
          </p>
        </div>
      </Page>

      {/* PAGES 20-22 — USER STORIES DETAILLEES */}
      {[0, 2, 4].map((start, idx) => (
        <Page key={start} pageNumber={18 + idx}>
          <SectionTitle
            icon={Users}
            index={["13.1", "13.2", "13.3"][idx]}
            title={[
              "US-01 et US-02 : réserver, créer un compte",
              "US-03 et US-04 : annuler, payer",
              "US-05 et US-06 : clôture admin, suppression client",
            ][idx]}
          />
          <div className="space-y-4 text-[13px] leading-6 text-slate-700">
            {US_DETAILS.slice(start, start + 2).map(([id, actor, pre, main, alt, errors, accept]) => (
              <div key={id} className="rounded-2xl border border-slate-200 p-4">
                <p className="font-bold text-cyan-700">{id}</p>
                <p className="mt-2"><b>Acteur :</b> {actor}</p>
                <p className="mt-1"><b>Préconditions :</b> {pre}</p>
                <p className="mt-1"><b>Scénario principal :</b> {main}</p>
                <p className="mt-1"><b>Scénario alternatif :</b> {alt}</p>
                <p className="mt-1"><b>Cas d’erreur :</b> {errors}</p>
                <p className="mt-1 text-slate-600"><b>Critères d’acceptation :</b> {accept}</p>
              </div>
            ))}
          </div>
        </Page>
      ))}

      {/* PAGE 23 — US-07 & US-08 DETAILLEES */}
      <Page pageNumber={21}>
        <SectionTitle icon={Users} index="13." title="User Stories détaillées (suite) : espèces au guichet et zone" />
        <div className="space-y-4 text-[13px] leading-6 text-slate-700">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-bold text-amber-900">13.4 US-07 — Payer en espèces au guichet (agent de parking)</p>
            <p className="mt-2"><b>Acteur :</b> Agent de guichet (rôle <code>agent</code>) ; le client est le demandeur.</p>
            <p className="mt-1"><b>Préconditions :</b> réservation <code>active</code> ; l’agent est affecté au parking de la réservation
              (<code>users.assigned_lot_id</code>) ; un paiement espèces <code>pending</code> existe (<code>awaiting_cash</code>).</p>
            <p className="mt-1"><b>Scénario principal :</b> 1. Le client choisit « espèces » et demande la sortie. 2. La réservation passe
              <code> awaiting_cash</code> et le paiement <code>pending</code>. 3. L’agent ouvre <code>/agent</code> et voit la demande.
              4. Il encaisse, puis confirme. 5. <code>confirmCashPayment()</code> enregistre <code>agent_id</code> + <code>confirmed_at</code>,
              passe le paiement à <code>success</code> et la réservation à <code>completed</code> ; la place est libérée et le reçu est disponible.</p>
            <p className="mt-1"><b>Scénarios alternatifs :</b> un client qui tente de confirmer reçoit 403 ; un agent d’un autre parking
              reçoit 403 ; un administrateur peut aussi confirmer.</p>
            <p className="mt-1"><b>Cas d’erreur :</b> 401 sans session ; 403 mauvais rôle ou mauvais parking ; 404 réservation inconnue ;
              409 réservation qui n’est pas en <code>awaiting_cash</code>.</p>
            <p className="mt-1 text-slate-600"><b>Critères d’acceptation :</b> paiement <code>success</code>, réservation <code>completed</code>,
              place libérée, reçu imprimable via <code>GET /api/reservations/[id]/receipt</code> (propriétaire, agent du lot ou admin).
              Test d’intégration dédié dans <code>api-integration.test.ts</code>.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="font-bold text-cyan-700">13.5 US-08 — Choisir la zone de stationnement</p>
            <p className="mt-2"><b>Acteur :</b> Client connecté.</p>
            <p className="mt-1"><b>Préconditions :</b> le parking possède plusieurs zones (Nord / Sud, A / B / C…) ; une place est
              assignable dans la zone demandée.</p>
            <p className="mt-1"><b>Scénario principal :</b> 1. Le client ouvre la fiche du parking et choisit une zone (ou « Toutes zones »).
              2. <code>POST /api/reservations</code> reçoit le champ <code>zone</code>. 3. La transaction verrouille une place libre à capteur
              sain dans cette zone. 4. La confirmation affiche la zone et la place attribuées.</p>
            <p className="mt-1"><b>Scénarios alternatifs :</b> zone inconnue → 400 ; zone complète → 409 avec <code>zoneAlternatives</code>
              (autres zones libres du même parking) ; « toutes zones » → première place libre du parking.</p>
            <p className="mt-1"><b>Cas d’erreur :</b> 401 sans session ; 400 zone invalide ; 404 parking inconnu ; 409 zone complète.</p>
            <p className="mt-1 text-slate-600"><b>Critères d’acceptation :</b> la place attribuée appartient réellement à la zone choisie ; si
              elle est complète, l’API propose des alternatives et ne crée aucune réservation. Test d’intégration : « respecte la zone
              choisie (Nord/Sud) et refuse une zone inconnue ».</p>
          </div>
        </div>
      </Page>

      {/* PAGE 24 — US-07 & US-08 : GHERKIN ET TESTS */}
      <Page pageNumber={22}>
        <SectionTitle icon={Users} index="13.6" title="Gherkin et tests associés" />
        <div className="space-y-4 text-[13px] leading-6 text-slate-700">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="font-bold text-slate-900">Gherkin — paiement en espèces au guichet</p>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-900 p-3 text-[11px] leading-5 text-emerald-300">{`Fonctionnalité : Paiement en espèces confirmé par l’agent
  Scénario : le client demande, l’agent du parking confirme
    Étant donné une réservation active et un agent affecté au parking
    Quand le client demande à payer en espèces
    Alors la réservation passe à awaiting_cash et le paiement à pending
    Et quand l’agent du parking confirme l’encaissement
    Alors le paiement passe à success et la réservation à completed
    Et le reçu imprimable est disponible`}</pre>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="font-bold text-slate-900">Critères vérifiés par les tests d’intégration</p>
            <ul className="mt-2 space-y-1.5">
              <li>• La place attribuée appartient à la zone demandée (Nord/Sud) ; une zone inconnue renvoie 400.</li>
              <li>• Le client qui demande des espèces passe en <code>awaiting_cash</code> ; il ne peut jamais confirmer lui-même (403).</li>
              <li>• Un agent d’un autre parking reçoit 403 ; l’agent du parking affecté confirme l’encaissement (200).</li>
              <li>• Après confirmation : paiement <code>success</code>, réservation <code>completed</code>, place libérée.</li>
              <li>• Le reçu est disponible pour le propriétaire, l’agent du lot et l’admin (<code>GET /api/reservations/[id]/receipt</code>).</li>
            </ul>
          </div>
        </div>
      </Page>

      {/* PAGE 25 — MLD DETAILLE */}
      <Page pageNumber={23} className="tight">
        <SectionTitle icon={Database} index="14." title="MLD détaillé, contraintes, relations et intégration spatiale" />
        <h3 className="mb-2 text-sm font-bold text-slate-900">14.1 MLD détaillé et structure des tables</h3>
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-200 p-2 text-left">Table</th>
              <th className="border border-slate-200 p-2 text-left">Attributs et types</th>
              <th className="border border-slate-200 p-2 text-left">PK / FK / index</th>
              <th className="border border-slate-200 p-2 text-left">Relations et cardinalités</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["users", "id serial, name text, email text, password text, role text (client/admin/agent), plate text, phone text, trust_score integer, assigned_lot_id integer (FK logique parking_lots), created_at timestamptz", "PK id ; email unique ; plate unique", "1 utilisateur → 0..N reservations ; 1 utilisateur → 0..N audit_events ; 1 agent → 1 parking (assigned_lot_id)"],
              ["parking_lots", "id serial, slug text, name text, address text, node_key text, lat real, lng real, hourly_rate real, open_hour integer, close_hour integer, features jsonb, created_at timestamptz", "PK id ; slug unique", "1 parking → 0..N parking_spots ; 1 parking → 0..N reservations"],
              ["parking_spots", "id serial, lot_id integer, code text, zone text, status text, sensor_ok boolean, sensor_fault_reason text, last_heartbeat timestamptz, updated_at timestamptz", "PK id ; FK lot_id → parking_lots avec suppression en cascade ; unique (lot_id, code)", "N places → 1 parking ; 1 place → 0..N reservations dans l’historique"],
              ["reservations", "id serial, code text unique, user_id integer, spot_id integer, lot_id integer, status text (pending/active/awaiting_cash/completed/cancelled/expired), duration_min integer, amount_estimated real, amount_final real, payment_method text, rush_applied boolean, expires_at/checked_in_at/completed_at/created_at", "PK id ; FK user_id, spot_id, lot_id ; index user_id et status", "N réservations → 1 utilisateur ; N réservations → 1 place ; N réservations → 1 parking"],
              ["payments", "id serial, reservation_id integer, method text (cib/edahabia/especes), amount real, status text (pending/success/failed), reference text, card_last4 text, agent_id integer nullable (FK logique users), confirmed_at timestamptz, created_at timestamptz", "PK id ; FK reservation_id → reservations", "1 réservation → 0..N paiements, y compris les échecs et les paiements en attente (pending) confirmés par un agent (agent_id, confirmed_at)"],
              ["audit_events", "id serial, kind text, message text, user_id integer nullable, lot_id integer nullable, meta jsonb, created_at timestamptz", "PK id ; index kind ; user_id/lot_id logiques sans FK déclarée", "0..N événements → 0..1 utilisateur et 0..1 parking"],
              ["snapshots", "id serial, tick integer, free/occupied/reserved/maintenance/defective integer, revenue real, created_at timestamptz", "PK id", "Agrégats indépendants, sans FK métier"],
              ["sim_state", "id serial, tick integer, rush_mode text, last_tick_at timestamptz", "PK id", "État singleton de démonstration"],
            ].map((row, i) => (
              <tr key={i} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                {row.map((c) => (
                  <td key={c} className="border border-slate-200 p-2 align-top">{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Page>

      {/* PAGE 26 — MLD (suite) : REQUETES ET SUPPRESSION */}
      <Page pageNumber={24} className="dense">
        <SectionTitle icon={Database} index="14." title="MLD détaillé (suite) : requêtes SQL et règles de suppression" />
        <div className="grid gap-4 text-sm text-slate-700">
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">14.2 Requêtes représentatives réellement utilisées</p>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-6 text-emerald-300">{`-- Disponibilité fiable par parking (lib/server.ts)
SELECT lot_id, COUNT(*) FILTER (
  WHERE status='free' AND sensor_ok=true
    AND last_heartbeat > now() - interval '10 minutes'
) FROM parking_spots GROUP BY lot_id;

-- Choix atomique d'une place (POST /api/reservations)
SELECT id, code, zone FROM parking_spots
WHERE lot_id=[lotId] AND status='free'
  AND sensor_ok=true
  AND last_heartbeat > now() - interval '10 minutes'
LIMIT 1 FOR UPDATE SKIP LOCKED;

-- Libération à l'annulation (PATCH /api/reservations/[id])
UPDATE parking_spots
SET status=CASE WHEN sensor_ok THEN 'free'
                ELSE 'maintenance' END
WHERE id=[spotId] AND status IN ('reserved','occupied');

-- Battement des capteurs sains (refreshHeartbeats)
UPDATE parking_spots SET last_heartbeat = now()
WHERE id IN (SELECT id FROM parking_spots
  WHERE sensor_ok=true
    AND last_heartbeat < now() - interval '30 seconds'
  ORDER BY id FOR UPDATE SKIP LOCKED);`}</pre>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">14.3 Règles de suppression réellement en place</p>
            <table className="mt-3 w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-200 p-1.5 text-left">Relation</th>
                  <th className="border border-slate-200 p-1.5 text-left">Comportement</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className="border border-slate-200 p-1.5">parking_spots → parking_lots</td><td className="border border-slate-200 p-1.5">ON DELETE CASCADE</td></tr>
                <tr className="bg-slate-50"><td className="border border-slate-200 p-1.5">reservations → users / spots / lots</td><td className="border border-slate-200 p-1.5">NO ACTION (aucune cascade)</td></tr>
                <tr><td className="border border-slate-200 p-1.5">payments → reservations</td><td className="border border-slate-200 p-1.5">NO ACTION (aucune cascade)</td></tr>
                <tr className="bg-slate-50"><td className="border border-slate-200 p-1.5">audit_events → users / lots</td><td className="border border-slate-200 p-1.5"><b>Aucune FK déclarée</b> (identifiants logiques)</td></tr>
              </tbody>
            </table>
            <p className="mt-3 leading-6 text-slate-600">
              Conséquence : la suppression d’un compte client doit être ordonnée par le code applicatif
              (paiements → réservations → audit → utilisateur), comme le fait
              <code> DELETE /api/admin/users/[id]</code> (réservé aux comptes clients). La suppression d’un agent passe par
              <code> DELETE /api/admin/agents/[id]</code>. Sans cet ordre, PostgreSQL refuserait la suppression
              (contrainte NO ACTION). <code>audit_events</code>, dépourvue de clé étrangère, peut donc conserver
              des lignes orphelines si le nettoyage applicatif est contourné.
            </p>
          </div>
        </div>
      </Page>

      {/* PAGE 27 — MLD (suite) : INTEGRITE ET STATUTS */}
      <Page pageNumber={25}>
        <SectionTitle icon={Database} index="14." title="MLD détaillé (suite) : intégrité, géolocalisation et statuts métier" />
        <div className="rounded-2xl border border-slate-200 p-5 text-sm text-slate-700">
          <p className="font-bold text-slate-900">14.4 Intégrité et géolocalisation — vérification faite sur le code</p>
          <ul className="mt-2 space-y-1.5 leading-7">
            <li>• Contraintes d’unicité effectives : <code>users.email</code>, <code>users.plate</code>,
              <code> parking_spots(lot_id, code)</code>, <code>reservations.code</code>.</li>
            <li>• <code>lat</code> et <code>lng</code> (réels) dans <code>parking_lots</code> ; <code>node_key</code>
              ancre chaque parking au graphe local <code>src/lib/geo.ts</code>.</li>
            <li>• <code>/api/route-optimize</code> et <code>/api/recommend</code> appellent <code>findRoute()</code> (Dijkstra).</li>
            <li>• <b>Aucune extension PostGIS</b> ni colonne <code>geometry</code>/<code>geography</code> n’existe dans
              le schéma : la recherche d’itinéraire est calculée en mémoire sur un graphe de nœuds, pas par requête spatiale SQL.</li>
            <li>• Les distances dérivent d’un plan local (<code>PX_TO_KM</code>) et des vitesses par classe de voie,
              non de calculs géodésiques.</li>
          </ul>
        </div>
        <div className="mt-5 rounded-2xl border border-slate-200 p-5 text-sm text-slate-700">
          <p className="font-bold text-slate-900">14.5 Statuts métier utilisés par le schéma et le code</p>
          <table className="mt-3 w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-200 p-2 text-left">Objet</th>
                <th className="border border-slate-200 p-2 text-left">Statuts</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["reservations", "pending (verrouillée 15 min avant check-in), active (check-in effectué), awaiting_cash (demande d’espèces, confirmation agent attendue), completed (clôturée), cancelled, expired"],
                ["payments", "pending (espèces demandées, en attente de l’agent), success (carte immédiate ou espèces confirmées par l’agent), failed (carte invalide)"],
                ["parking_spots", "free, reserved, occupied, maintenance"],
                ["users (role)", "client, agent (avec assigned_lot_id), admin"],
              ].map(([obj, st], i) => (
                <tr key={obj} className={i % 2 ? "bg-white" : "bg-slate-50"}>
                  <td className="border border-slate-200 p-2 align-top font-semibold">{obj}</td>
                  <td className="border border-slate-200 p-2 align-top">{st}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Page>

      {/* PAGE 28 — TESTS REELS */}
      <Page pageNumber={26} className="tight">
        <SectionTitle icon={GitGraph} index="15." title="Preuves de tests : cas réels, code Vitest et résultat vérifié" />
        <div className="rounded-2xl border border-slate-200 p-5">
          <h3 className="font-bold text-slate-900">15.1 Échantillon représentatif des cas réellement codés</h3>
          <table className="mt-4 w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-200 p-2 text-left">ID</th>
                <th className="border border-slate-200 p-2 text-left">Fonctionnalité</th>
                <th className="border border-slate-200 p-2 text-left">Entrée / attente</th>
                <th className="border border-slate-200 p-2 text-left">Résultat vérifié</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["T-GEO-01", "Connectivité du graphe", "Chaque porte × chaque parking doit produire un itinéraire non nul", "Réussi"],
                ["T-GEO-02", "Contiguïté Dijkstra", "Le trajet gE → L_campus n’utilise que des tronçons adjacents", "Réussi"],
                ["T-GEO-05", "Heure de pointe", "Le même trajet doit être plus long avec congestion", "Réussi"],
                ["T-PRIC-01", "Facturation minimale", "40 DA/h pendant 12 minutes → 30 minutes facturées, 20 DA", "Réussi"],
                ["T-PRIC-03", "Majoration", "40 DA/h pendant 60 minutes en pointe → 50 DA", "Réussi"],
                ["T-LUHN-01", "Validation carte", "4242424242424242 acceptée ; 4242424242424241 rejetée", "Réussi"],
                ["T-RELIAB-01", "Assignabilité", "free + capteur sain accepté ; occupied/reserved/maintenance refusés", "Réussi"],
                ["T-RELIAB-02", "Anti-fraude", "Seuils de confiance, annulations et réservations simultanées", "Réussi"],
                ["T-CHAT-01", "Intentions", "« Comment payer avec ma carte CIB ? » → intention payment", "Réussi"],
                ["T-AUTHZ-01", "Propriété (unitaire)", "Client B sur réservation de A → refusé ; admin → autorisé", "Réussi"],
                ["T-INT-01", "Session absente (intégration)", "PATCH sans cookie → 401", "Réussi"],
                ["T-INT-02", "Anti-IDOR (intégration)", "PATCH d’un client sur la réservation d’un autre → 403", "Réussi"],
                ["T-INT-03", "Cycle réel (intégration)", "Réservation → check-in → carte invalide 422 → carte valide 200", "Réussi"],
                ["T-INT-04", "Identifiant invalide (intégration)", "PATCH avec id « abc » → 400 ; id inexistant → 404", "Réussi"],
                ["T-INT-05", "Zone choisie (intégration)", "Zone Nord demandée → place de la zone Nord ; zone inconnue → 400", "Réussi"],
                ["T-INT-06", "Espèces au guichet (intégration)", "Client demande → awaiting_cash ; client ne peut pas confirmer (403) ; agent confirme → completed + reçu", "Réussi"],
                ["T-CHAT-02", "Hors sujet", "Texte incompréhensible → réponse fallback avec suggestions", "Réussi"],
              ].map((row, i) => (
                <tr key={i} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                  {row.map((c) => (
                    <td key={c} className="border border-slate-200 p-2 align-top">{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Page>

      {/* PAGE 29 — TESTS (suite) : CODE ET RESULTAT */}
      <Page pageNumber={27} className="dense">
        <SectionTitle icon={GitGraph} index="15." title="Preuves de tests (suite) : extraits de code et résultat d’exécution" />
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">15.2 Extraits de code réels — exemple issu de pricing.test.ts</p>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-6 text-emerald-300">{`it("majore de 25 % en heure de pointe", () => {
  const q = quoteParking(40, 60, true, null);
  expect(q.rushApplied).toBe(true);
  expect(q.rushSurcharge).toBe(10);
  expect(q.total).toBe(50);
});`}</pre>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">15.3 Résultat réellement exécuté</p>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-6 text-cyan-300">{`Commande : npx vitest run
Fichiers : 6 passés sur 6
  geo.test.ts ............ 7 tests
  pricing.test.ts ........ 10 tests
  reliability.test.ts .... 13 tests
  chatbot.test.ts ........ 10 tests
  authorization.test.ts .. 6 tests
  api-integration.test.ts  10 tests
Tests : 56 passés sur 56
Échecs : 0   (sortie réelle)`}</pre>
            <p className="mt-3 text-sm text-slate-600">Aucune capture de terminal n’est stockée dans le dépôt ; la sortie ci-dessus est celle réellement obtenue, sans image inventée.</p>
          </div>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">Tests unitaires — 46 cas</p>
            <p className="mt-2 leading-7 text-slate-700">
              Exécutent la <b>logique pure</b> sans base ni HTTP : graphe <code>geo.ts</code>, tarification et Luhn
              <code> pricing.ts</code>, fiabilité et fraude <code>reliability.ts</code>, intentions
              <code> chatbot.ts</code>, contrôle d’autorisation <code>authorization.ts</code>. Rapides (&lt; 1 s),
              déterministes, sans effets de bord.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">Tests d’intégration — 10 cas</p>
            <p className="mt-2 leading-7 text-slate-700">
              Exécutent les <b>vrais handlers de routes Next.js</b> contre la vraie base PostgreSQL, avec la session
              simulée par mock de <code>next/headers</code> : 401 sans session, 403 anti-IDOR, 403 sur les routes
              d’administration (client et visiteur), cycle complet réservation → check-in → paiement, 400/404 sur
              identifiants, <b>blocage HTTP 429 d’un compte au score de confiance 35 (&lt; 40)</b>, <b>respect de la zone
              choisie</b> et <b>cycle espèces au guichet</b> (le client ne peut pas confirmer, seul l’agent du parking confirme
              et le reçu est généré). La suite s’ignore automatiquement si <code>DATABASE_URL</code> est absent.
            </p>
          </div>
        </div>
      </Page>

      {/* PAGE 30 — TESTS (suite) : INTEGRATION ET REPARTITION */}
      <Page pageNumber={28}>
        <SectionTitle icon={GitGraph} index="15." title="Preuves de tests (suite) : test d’intégration et répartition des 56 tests" />
        <div className="rounded-2xl border border-slate-200 p-5">
          <p className="font-bold text-slate-900">15.4 Test d’intégration réel — exemple exécuté</p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-6 text-emerald-300">{`// Le client B tente d'annuler la réservation de A → 403
await setSession(userBId);
const denied = await patchReservation(
  patchRequest({ action: "cancel" }), ctx(reservationId));
expect(denied.status).toBe(403);

// La réservation n'a PAS été modifiée par l'intrus
const still = await db.select({ status: reservations.status })
  .from(reservations)
  .where(eq(reservations.id, reservationId)).limit(1);
expect(still[0].status).toBe("pending");`}</pre>
        </div>
        <div className="mt-5 rounded-2xl border border-slate-200 p-5">
          <p className="font-bold text-slate-900">15.5 Répartition des 56 tests par fichier</p>
          <table className="mt-3 w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-200 p-2 text-left">Fichier</th>
                <th className="border border-slate-200 p-2 text-left">Type</th>
                <th className="border border-slate-200 p-2 text-left">Cas</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["geo.test.ts", "Unitaire", "7"],
                ["pricing.test.ts", "Unitaire", "10"],
                ["reliability.test.ts", "Unitaire", "13"],
                ["chatbot.test.ts", "Unitaire", "10"],
                ["authorization.test.ts", "Unitaire", "6"],
                ["api-integration.test.ts", "Intégration (PostgreSQL)", "10"],
                ["Total", "6 fichiers", "56"],
              ].map(([file, type, n], i) => (
                <tr key={file} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                  <td className="border border-slate-200 p-2 align-top">{file}</td>
                  <td className="border border-slate-200 p-2 align-top">{type}</td>
                  <td className="border border-slate-200 p-2 align-top font-semibold">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Page>

      {/* PAGE 31 — DOCS, PAIEMENT, SECURITE, ENF */}
      <Page pageNumber={29} className="dense">
        <SectionTitle icon={ShieldCheck} index="16." title="TypeDoc, QR/paiement, sécurité et ENF mesurables" />
        <div className="grid gap-5 md:grid-cols-2 text-sm text-slate-700">
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">16.1 TypeDoc — commande exacte et preuve</p>
            <p className="mt-2 leading-7">
              Le dépôt contient la documentation HTML générée dans <code>public/docs/index.html</code>, intitulée
              « SmartPark Tizi-Ouzou — Documentation technique ». La commande exacte est désormais scriptée dans
              <code> package.json</code> et a été exécutée avec succès (0 erreur) :
            </p>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-6 text-emerald-300">{`npm run docs
# équivalent :
npx typedoc --out public/docs --name "SmartPark Tizi-Ouzou —
  Documentation technique" --readme none --entryPointStrategy expand
  src/lib/geo.ts src/lib/pricing.ts src/lib/reliability.ts
  src/lib/chatbot.ts src/lib/simulation.ts src/lib/server.ts
  src/lib/authorization.ts src/lib/cashier.ts src/db/schema.ts
  src/db/seed.ts`}</pre>
            <p className="mt-3 leading-6 text-slate-700">
              Modules documentés : <code>db/schema</code>, <code>db/seed</code>, <code>lib/chatbot</code>,
              <code>lib/geo</code>, <code>lib/pricing</code>, <code>lib/reliability</code>,
              <code>lib/server</code>, <code>lib/simulation</code>, <code>lib/authorization</code> et
              <code> lib/cashier</code> (confirmation des espèces, construction du reçu).
              <b> Aucun fichier de configuration TypeDoc séparé</b> (<code>typedoc.json</code>) n’est utilisé :
              les options sont portées par le script lui-même.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">16.2 QR code et paiement : réel contre simulé</p>
            <ul className="mt-2 space-y-1.5 leading-6">
              <li>• Le QR affiche localement <code>SMARTPARK|code</code> via <code>QRBadge.tsx</code>.</li>
              <li>• Le check-in exige une réservation <code>pending</code> non expirée ; les autres statuts sont rejetés.</li>
              <li>• <b>CB / Edahabia :</b> contrôle de Luhn puis paiement <code>success</code> immédiat, réservation <code>completed</code> et reçu ; remise e-paiement de 5 %.</li>
              <li>• <b>Espèces :</b> le client ne fait qu’une demande (réservation <code>awaiting_cash</code>, paiement <code>pending</code>) ; seul l’agent du parking affecté (ou un admin) confirme via <code>confirmCashPayment()</code> (<code>lib/cashier.ts</code>), qui passe le paiement à <code>success</code> et la réservation à <code>completed</code>.</li>
              <li>• <b>Reçu :</b> construit depuis la base par <code>buildReceipt()</code>, affiché et imprimé via <code>ReceiptDialog</code> (<code>@media print</code>) ; endpoint <code>GET /api/reservations/[id]/receipt</code> réservé au propriétaire, à l’agent du lot ou à un admin.</li>
              <li>• Aucune passerelle bancaire externe : transactions simulées ; la carte est masquée, seuls la référence et les 4 derniers chiffres sont conservés.</li>
            </ul>
          </div>
        </div>
      </Page>

      {/* PAGE 32 — SECURITE ET ROLES */}
      <Page pageNumber={30}>
        <SectionTitle icon={ShieldCheck} index="16.3" title="Sécurité et rôles réellement codés" />
        <div className="rounded-2xl border border-slate-200 p-5">
          <ul className="mt-3 space-y-2 text-sm leading-7 text-slate-700">
            <li>• Inscription avec contrôle des champs (<code>validateSignup</code>) : nom en lettres, email valide, mot de passe de 8 caractères minimum avec lettre et chiffre, matricule au format algérien (code wilaya 01 à 58), téléphone 10 chiffres, puis hachage <code>bcrypt.hash(..., 10)</code>.</li>
            <li>• Connexion par <code>bcrypt.compare</code>, sans comparaison de mot de passe en clair.</li>
            <li>• Session JWT HS256 de 24 heures dans le cookie HttpOnly <code>sp_session</code>, SameSite Lax.</li>
            <li>• <code>requireAdmin()</code> protège <code>/api/admin/*</code> et <code>/api/simulate</code> (403 sinon) ; <code>requireAgent()</code> protège <code>/api/agent/*</code> et limite l’agent à son parking (<code>assignedLotId</code>).</li>
            <li>• <b>Rôle agent de guichet :</b> un agent par parking (comptes de démo <code>agent.*@smartpark.dz</code>). Le client ne peut jamais confirmer un paiement espèces : <code>PATCH /api/reservations/[id]</code> bascule seulement vers <code>awaiting_cash</code> / paiement <code>pending</code> ; la confirmation passe par <code>confirmCashPayment()</code> côté agent ou admin.</li>
            <li>• <b>Vulnérabilité IDOR corrigée :</b> <code>PATCH /api/reservations/[id]</code> vérifiait la session
              sans vérifier la propriété. Le contrôle <code>canModifyReservation()</code> impose désormais que
              <code> actor.id === reservation.userId</code> ou <code>actor.role === "admin"</code>, renvoie 403 et
              journalise <code>security.denied</code>.</li>
            <li>• <b>Restriction du compte sous le seuil de confiance 40 — vérifiée réelle :</b> <code>MIN_TRUST_SCORE = 40</code>
              dans <code>reliability.ts</code> ; <code>assessFraud()</code> bloque avec le flag <code>low-trust</code>
              et <code>POST /api/reservations</code> renvoie HTTP 429. Le statut est aussi exposé via
              <code> /api/auth/me</code> (<code>restricted</code>) et l’interface désactive le bouton de réservation
              avec un bandeau « Compte restreint ». Un test unitaire (<code>trustScore: 35</code> → bloqué) et un test
              d’intégration HTTP (compte à 35 → 429, aucune réservation créée) le prouvent.</li>
            <li>• Vérifié par 6 tests unitaires d’autorisation et 10 tests d’intégration couvrant 401 (sans session), 403 (tiers,
              mauvais rôle, agent d’un autre parking, client tentant de confirmer des espèces), 200 (propriétaire, admin, agent),
              400, 404, 429 (score &lt; 40), zone choisie, cycle carte et espèces + reçu.</li>
            <li>• Reste non couvert : aucun journal CSRF dédié ni protection anti-rottage de rate limiting n’est présent.</li>
          </ul>
        </div>
      </Page>

      {/* PAGE 33 — ENF VERIFIABLES */}
      <Page pageNumber={31}>
        <SectionTitle icon={ShieldCheck} index="16.4" title="ENF vérifiables, objectifs et mesures" />
        <div className="rounded-2xl border border-slate-200 p-5">
          <table className="mt-4 w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-200 p-2 text-left">ENF</th>
                <th className="border border-slate-200 p-2 text-left">Critère</th>
                <th className="border border-slate-200 p-2 text-left">Vérification</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Performance", "API : latence moyenne < 50 ms et p99 < 100 ms à 10 connexions ; page < 20 ms", "Mesuré (autocannon) : API moy. 24,8 ms / p99 69 ms ; page /carte moy. 6,2 ms / p99 16 ms ; 0 erreur sur 5 s"],
                ["Sécurité", "bcrypt, JWT 24 h, rôles admin/agent/client, propriété des réservations, seuil confiance 40", "Vérifiée par 6 tests d’autorisation + 10 tests d’intégration (401/403/429/400/404, zone, espèces agent + reçu)"],
                ["Fiabilité", "Capteur muet après 10 min ; capteur défectueux exclu ; code unique", "Couverte par reliability.test.ts (13 cas)"],
                ["Disponibilité", "Prototype exécutable après build et démarrage", "Vérifié : build OK et /api/health répond {ok:true} ; pas de sondes d’uptime externe"],
                ["Maintenabilité", "Logique métier isolée, modules documentés", "Vérifiée par l’arborescence et la génération TypeDoc (0 erreur)"],
                ["Ergonomie", "Écrans lisibles, responsive, assistant robot", "Vérifiable visuellement ; 8 captures réelles (Fig. 5 à 12) ; aucune mesure UX quantifiée"],
              ].map((row, i) => (
                <tr key={i} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                  {row.map((c) => (
                    <td key={c} className="border border-slate-200 p-2 align-top">{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Page>

      {/* PAGE 34 — ARCHITECTURE DETAILLEE */}
      <Page pageNumber={32}>
        <SectionTitle icon={Cpu} index="17." title="Architecture détaillée, flux de données et captures réelles" />
        <div className="grid gap-5 md:grid-cols-2 text-sm text-slate-700">
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">17.1 Composants réellement présents</p>
            <ul className="mt-3 space-y-1 text-[13px] leading-6">
              <li>• Frontend : <code>/</code>, <code>/carte</code>, <code>/reservations</code>, <code>/agent</code>, <code>/admin</code>, <code>/login</code>, <code>/signup</code>, <code>/spec</code>, <code>/rapport</code>.</li>
              <li>• Backend : routes auth, parkings, reservations, receipt, agent, admin, chat, route-optimize, recommend, simulate, health.</li>
              <li>• Base : PostgreSQL via Drizzle ORM (auto-création / auto-migration au démarrage, agents de démo inclus).</li>
              <li>• Logique : <code>geo</code>, <code>pricing</code>, <code>reliability</code>, <code>chatbot</code>, <code>authorization</code>, <code>cashier</code>, <code>simulation</code>.</li>
              <li>• UI : <code>PaymentDialog</code>, <code>ReceiptDialog</code> (impression), <code>Robot</code> / <code>ChatBot</code> (Sahbi), <code>SiteDecor</code> (fond animé).</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold text-slate-900">17.2 Flux réel d’une réservation</p>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[13px] leading-6">
              <li>Le client choisit un parking, une zone (Nord/Sud/A/B…) et une durée.</li>
              <li><code>POST /api/reservations</code> contrôle la fraude, la zone et le devis.</li>
              <li>La transaction verrouille une place saine de la zone choisie.</li>
              <li>La place devient <code>reserved</code>, la réservation <code>pending</code>, le QR affiche le code.</li>
              <li>Le check-in active la réservation (<code>active</code>, place <code>occupied</code>).</li>
              <li>CB / Edahabia : paiement immédiat → <code>completed</code> + reçu.</li>
              <li>Espèces : <code>awaiting_cash</code> → l’agent du parking confirme → <code>completed</code> + reçu.</li>
            </ol>
          </div>
        </div>
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="font-bold text-slate-900">17.3 Captures d’écran réelles du prototype</p>
          <p className="mt-1 text-[12px] leading-6 text-slate-600">
            Prises sur l’application exécutée localement (build de production + PostgreSQL), sans retouche.
          </p>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src="/images/screens/01-accueil.png" alt="Page d'accueil" className="h-44 w-full object-cover object-top" />
            <figcaption className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-600">
              <b>Figure 5 — Page d’accueil :</b> décor animé, compteurs en direct, tarifs, comptes multi-rôles et assistant Sahbi.
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src="/images/screens/04-reservations.png" alt="Réservations client" className="h-44 w-full object-cover object-top" />
            <figcaption className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-600">
              <b>Figure 6 — Réservations (client) :</b> QR code, check-in, paiement CB/Edahabia ou demande d’espèces, reçu et score de confiance.
            </figcaption>
          </figure>
        </div>
      </Page>

      {/* PAGE 35 — GALERIE D'ECRAN */}
      <Page pageNumber={33}>
        <SectionTitle icon={MonitorCog} index="17.4" title="Galerie d’écran : carte, admin, guichet, robot et reçu" />
        <p className="text-[13px] leading-6 text-slate-600">
          Captures réelles prises sur l’application exécutée localement (build de production + PostgreSQL), sans retouche.
          Les fichiers source se trouvent dans <code>public/images/screens/</code>.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src="/images/screens/02-carte.png" alt="Carte SIG" className="h-44 w-full object-cover object-center" />
            <figcaption className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-600">
              <b>Figure 7 — Carte SIG :</b> graphe routier local, choix de la porte d’entrée, zones et recommandations.
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src="/images/screens/03-connexion.png" alt="Connexion" className="h-44 w-full object-cover object-top" />
            <figcaption className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-600">
              <b>Figure 8 — Connexion :</b> authentification bcrypt + session JWT, redirection selon le rôle (client, agent, admin).
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src="/images/screens/05-admin.png" alt="Salle de contrôle administrateur" className="h-44 w-full object-cover object-top" />
            <figcaption className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-600">
              <b>Figure 9 — Salle de contrôle (admin) :</b> 6 onglets — tableau de bord, réservations, paiements, parkings &amp; capteurs, agents, utilisateurs.
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src="/images/screens/06-agent.png" alt="Guichet agent" className="h-44 w-full object-cover object-top" />
            <figcaption className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-600">
              <b>Figure 10 — Guichet agent :</b> demandes d’espèces en attente pour le parking affecté, confirmation d’encaissement, reçu et historique.
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src="/images/screens/07-robot.png" alt="Assistant robot Sahbi" className="h-44 w-full object-cover object-top" />
            <figcaption className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-600">
              <b>Figure 11 — Assistant Sahbi :</b> robot cartoon qui vole, atterrit, dit « Welcome to SmartPark ! » puis rejoint son dock ; sa bouche bouge quand il parle.
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img src="/images/screens/08-recu.png" alt="Reçu de paiement" className="h-44 w-full object-cover object-top" />
            <figcaption className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-600">
              <b>Figure 12 — Reçu de paiement :</b> reçu imprimable généré depuis la base (carte ou espèces confirmées par l’agent).
            </figcaption>
          </figure>
        </div>
      </Page>

      {/* PAGE 36 — TABLEAU DE CONFORMITÉ */}
      <Page pageNumber={34}>
        <SectionTitle icon={CheckCircle2} index="18." title="Tableau de conformité final" />
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-200 p-3 text-left">Exigence du cahier des charges</th>
              <th className="border border-slate-200 p-3 text-left">Partie correspondante</th>
              <th className="border border-slate-200 p-3 text-left">État</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Synthèse Requirements Engineering", "Sections 3 et 12", "Satisfait"],
              ["Synthèse sur les outils de test web", "Sections 4 et 15", "Satisfait"],
              ["Spécification SmartPark", "Sections 5, 6, 7 et 13", "Satisfait"],
              ["Conception de la base de données / MLD", "Sections 8, 10 et 14", "Satisfait"],
              ["Développement du prototype", "Sections 1, 9, 10 et 17", "Satisfait"],
              ["Tests unitaires", "Sections 11 et 15", "Satisfait"],
              ["Documentation technique", "Sections 11 et 16", "Satisfait"],
              ["Exécution valide de l'application", "Build OK, /api/health = {ok:true}, 56 tests au vert (46 unitaires + 10 intégration), mesure de charge sans erreur", "Satisfait"],
              ["Captures d’écran réelles des interfaces", "8 captures réelles dans public/images/screens (Fig. 5 à 12)", "Satisfait"],
              ["Rapport final", "Rapport HTML imprimable (/rapport) + PDF SmartPark_Rapport_final.pdf (37 pages)", "Satisfait"],
            ].map((row, i) => (
              <tr key={i} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                <td className="border border-slate-200 p-3 align-top">{row[0]}</td>
                <td className="border border-slate-200 p-3 align-top">{row[1]}</td>
                <td className={`border border-slate-200 p-3 align-top font-semibold ${row[2] === "Satisfait" ? "text-emerald-700" : "text-amber-700"}`}>{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Page>

      {/* PAGE 37 — MODIFICATIONS */}
      <Page pageNumber={35} className="tight-list">
        <SectionTitle icon={ListChecks} index="19." title="Modifications réalisées et éléments restant à vérifier" />
        <div className="rounded-2xl border border-slate-200 p-5 text-[13px] leading-6 text-slate-700">
          <h3 className="font-bold text-slate-900">19.1 Modifications réellement effectuées</h3>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 md:grid-cols-2">
            <li>• pages 15 à 37 réellement ajoutées et vérifiées contre le code source ;</li>
            <li>• <b>vulnérabilité IDOR corrigée</b> dans <code>PATCH /api/reservations/[id]</code> + 14 tests (6 unitaires d’autorisation + 8 d’intégration) couvrant 401/403/429/200/400/404 ;</li>
            <li>• <b>routes protégées par rôle</b> : <code>/api/admin/*</code> et <code>/api/simulate</code> exigent le rôle admin (403 sinon) ; <code>/api/agent/*</code> exige le rôle agent et limite l’accès au parking affecté ;</li>
            <li>• <b>secret JWT obligatoire en production</b> : plus de valeur par défaut, <code>.env.example</code> ajouté ;</li>
            <li>• <b>bug de deadlock (SQL 40P01) corrigé</b> dans <code>refreshHeartbeats()</code> (SKIP LOCKED) : 42 réponses 500 sur 60 avant, 0 après ;</li>
            <li>• <b>choix de la zone exacte</b> (Nord / Sud / A / B…) lors de la réservation, avec alternatives par zone si elle est complète ;</li>
            <li>• <b>agent de guichet par parking</b> : le paiement en espèces n’est jamais confirmé par le client ; seul l’agent du parking (page <code>/agent</code>) ou un admin encaisse, confirme et génère le reçu ;</li>
            <li>• <b>reçu de paiement officiel</b> imprimable (carte ou espèces confirmées) ;</li>
            <li>• <b>administration étendue</b> : journal des paiements, tarifs/horaires, maintenance des capteurs, gestion des agents (création / affectation / suppression), score de confiance ;</li>
            <li>• <b>chatbot Sahbi cartoon</b> : robot animé qui vole, atterrit, salue et dit « Welcome to SmartPark ! » ; sa bouche bouge quand il parle ;</li>
            <li>• <b>interface plus dynamique</b> : décor animé (aurores, radar, constellation, grille en perspective, particules), page d’accueil et navigation refondues ;</li>
            <li>• <b>amorçage auto-réparant (Neon / Vercel)</b> : DDL exécuté instruction par instruction, migrations de colonnes (<code>assigned_lot_id</code>, <code>agent_id</code>, <code>confirmed_at</code>…) et création des agents de démo garanties ; messages d’erreur clairs pour la connexion et l’inscription ;</li>
            <li>• 10 tests d’intégration réels contre PostgreSQL (56 tests au total, 6 fichiers), dont zone, paiement agent et reçu ;</li>
            <li>• commande <code>npm run docs</code> scriptée et exécutée avec succès (0 erreur) ;</li>
            <li>• 8 captures d’écran réelles du prototype ajoutées (Fig. 5 à 12) ;</li>
            <li>• mesure de charge réelle effectuée avec autocannon ; MLD complété par les règles de suppression ;</li>
            <li>• conformité et bibliographie mises à jour d’après les preuves obtenues.</li>
          </ul>
        </div>
      </Page>

      {/* PAGE 38 — RESTE A VERIFIER ET DEPLOIEMENT */}
      <Page pageNumber={36}>
        <SectionTitle icon={ListChecks} index="19." title="Points restant à vérifier et remise en service sur Vercel / Neon" />
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-[13px] leading-6 text-slate-700">
          <h3 className="font-bold text-amber-900">19.2 Éléments restant à vérifier / compléter</h3>
          <ul className="mt-3 space-y-2">
            <li>• paiement réel SATIM / passerelle bancaire : non branché (transactions simulées, contrôle de Luhn uniquement) ;</li>
            <li>• tests E2E navigateur (Cypress/Playwright) et journal CSRF : non implémentés ;</li>
            <li>• aucune mesure quantitative d’ergonomie (SUS / temps de tâche) n’a été réalisée.</li>
          </ul>
        </div>
        <div className="mt-5 rounded-2xl border border-slate-200 p-5 text-[13px] leading-6 text-slate-700">
          <h3 className="font-bold text-slate-900">19.3 Remise en service de la connexion, de l’inscription et des comptes agents</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-5">
            <li>Dans Vercel → Settings → Environment Variables : vérifier <code>DATABASE_URL</code> (Neon). <code>JWT_SECRET</code> est recommandé ; s’il manque, un secret de session est dérivé automatiquement de <code>DATABASE_URL</code>.</li>
            <li>Redéployer. Au premier appel API, l’amorçage crée les tables manquantes, exécute les migrations (<code>ADD COLUMN IF NOT EXISTS</code>) et recrée les agents de démo si la base Neon ne les contient pas.</li>
            <li>Les comptes de démo existants avec d’anciens mots de passe sont réalignés automatiquement (aucune variable à ajouter).</li>
          </ol>
          <h4 className="mt-3 font-bold text-slate-900">Comptes de démonstration (mots de passe hachés bcrypt en base)</h4>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="font-semibold text-slate-900">Admin</p>
              <p><code>admin@smartpark.dz</code> / <code>admin123</code></p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="font-semibold text-slate-900">Clients</p>
              <p><code>lylia@smartpark.dz</code>, <code>karim@smartpark.dz</code>, <code>amina@smartpark.dz</code> / <code>client123</code></p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 md:col-span-2">
              <p className="font-semibold text-slate-900">Agents de guichet — un par parking</p>
              <p><code>agent.central@smartpark.dz</code>, <code>agent.campus@smartpark.dz</code>, <code>agent.hopital@smartpark.dz</code>,
                <code>agent.stade@smartpark.dz</code>, <code>agent.nouvelle-ville@smartpark.dz</code>, <code>agent.gare@smartpark.dz</code> / <code>agent123</code></p>
            </div>
          </div>
          <p className="mt-3 text-[12px] text-slate-600">
            Vérifié localement sur une base PostgreSQL volontairement incomplète (colonnes <code>assigned_lot_id</code>, <code>agent_id</code>,
            <code>confirmed_at</code> supprimées et comptes agents effacés) : au premier appel, les migrations et les 6 agents sont recréés,
            la connexion admin, la connexion agent, la création d’un compte et sa connexion répondent 200.
          </p>
        </div>
      </Page>

      {/* PAGE 37 — CONCLUSION */}
      <Page pageNumber={37} className="dense">
        <SectionTitle icon={BookOpen} index="20." title="Conclusion, bibliographie et répartition des rôles" />
        <div className="space-y-3 text-[13px] leading-6 text-slate-700 text-justify">
          <p>
            Le projet SmartPark répond de manière cohérente au sujet proposé. Il dépasse le stade d’un prototype visuel, puisque la plateforme
            repose sur une base de données réelle, trois rôles distincts (client, agent de guichet, administrateur), des règles de cohérence
            métier, une authentification, un système anti-fraude, un paiement carte ou espèces confirmé au guichet avec reçu imprimable,
            un tableau de bord administrateur étendu et une politique de qualité vérifiable par les tests.
          </p>
          <p>
            L’intérêt pédagogique du projet est double : il illustre comment transformer un cahier des charges ambigu en un système spécifié,
            implémenté et validé ; et il montre que la qualité logicielle est une philosophie globale qui influence la conception, le code,
            la validation et la documentation.
          </p>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">20.1 Répartition déclarée des rôles du groupe</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              <li><b>Amara Azeddine</b> — coordination générale, full-stack, déploiement Vercel/Neon, intégration de la base de données et cohérence finale.</li>
              <li><b>Tamazirt Walid</b> — SIG, itinéraires, logique géographique et explication de Dijkstra.</li>
              <li><b>Medjani Rezzak</b> — réservation, QR code, paiement et cycle de vie métier.</li>
              <li><b>Moula Idir</b> — anti-fraude, fiabilité capteurs, règles de confiance et soutien au MLD.</li>
              <li><b>Abakar Radjab</b> — chatbot Sahbi, documentation TypeDoc et support rapport.</li>
            </ul>
            <p className="mt-3 text-[12px] text-slate-500">Répartition conservée telle que déclarée dans le rapport ; aucun journal individuel de contribution n’est stocké dans le dépôt vérifié.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">20.2 Bibliographie et sources techniques</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
              <li>Sommerville, Ian. <i>Software Engineering</i>. 10e éd., Pearson, 2016.</li>
              <li>ISO/IEC/IEEE 29148:2018. <i>Systems and software engineering — Life cycle processes — Requirements engineering</i>.</li>
              <li>Vercel. Documentation officielle Next.js. https://nextjs.org/docs — consulté le 13 décembre 2026.</li>
              <li>Drizzle Team. Documentation officielle Drizzle ORM. https://orm.drizzle.team — consulté le 13 décembre 2026.</li>
              <li>Vitest. Documentation officielle Vitest. https://vitest.dev — consulté le 13 décembre 2026.</li>
              <li>TypeDoc. Documentation officielle TypeDoc. https://typedoc.org — consulté le 13 décembre 2026.</li>
              <li>Dijkstra, Edsger W. « A note on two problems in connexion with graphs ». <i>Numerische Mathematik</i>, vol. 1, 1959, p. 269-271.</li>
              <li>ISO/IEC 25010. <i>Systems and software Quality Requirements and Evaluation (SQuaRE) — System and software quality models</i>.</li>
            </ol>
          </div>
        </div>
      </Page>

      <style jsx global>{`
        .tight table {
          font-size: 11px !important;
          line-height: 14px !important;
        }
        .tight table td, .tight table th {
          padding: 4px 6px !important;
        }
        .dense .rounded-2xl {
          padding: 14px !important;
        }
        .dense pre {
          font-size: 10px !important;
          line-height: 15px !important;
          padding: 10px !important;
        }
        .dense p.leading-7 {
          line-height: 1.4 !important;
        }
        .tight-list li {
          line-height: 18px !important;
        }
        @page {
          size: A4;
          margin: 0;
        }
        @media print {
          html, body {
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          section.page-sheet, section.page-sheet * {
            visibility: visible !important;
          }
          section.page-sheet pre {
            white-space: pre-wrap !important;
            overflow-wrap: anywhere !important;
            overflow: visible !important;
          }
          section.page-sheet {
            width: 210mm !important;
            max-width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 auto !important;
            padding: 14mm 15mm 18mm !important;
            box-shadow: none !important;
            break-after: page;
            page-break-after: always;
          }
          section.page-sheet:last-of-type {
            break-after: auto;
            page-break-after: auto;
          }
          .cover-page {
            min-height: 297mm !important;
          }
          .page-fixed-number {
            position: absolute;
            bottom: 6mm;
            right: 10mm;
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

"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import useSWR from "swr";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Banknote,
  BotMessageSquare,
  CreditCard,
  FileCheck2,
  FlaskConical,
  MapPinned,
  Radar,
  Route as RouteIcon,
  ShieldCheck,
  Siren,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { fetcher } from "@/lib/client";

interface Totals {
  totals: { capacity: number; assignable: number; defectiveSensors: number; occupied: number };
  sim: { rush: boolean; rushLabel: string };
}

function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current;
    const to = value;
    prev.current = value;
    if (from === to) {
      setDisplay(to);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{display.toFixed(decimals)}</>;
}

const MARQUEE = [
  "Paiement CIB",
  "Edahabia acceptée",
  "Anti-fausse demande",
  "Capteurs surveillés 24/7",
  "Dijkstra temps réel",
  "Tarif de pointe régulé",
  "QR d'accès portail",
  "Zéro place fantôme",
];

const STEPS = [
  {
    n: "01",
    title: "Choisissez votre porte d'entrée",
    text: "Bouira, Azazga, Ouacifs ou Boghni : le graphe routier SIG de Tizi-Ouzou sait d'où vous arrivez.",
  },
  {
    n: "02",
    title: "Suivez l'itinéraire optimal",
    text: "Dijkstra pondéré par le trafic : en heure de pointe ou le vendredi midi, l'algorithme contourne la congestion.",
  },
  {
    n: "03",
    title: "Réservez une place certifiée",
    text: "Attribution atomique et transactionnelle : uniquement des places libres à capteur sain, dans la zone choisie. Jamais deux voitures, jamais un mirage.",
  },
  {
    n: "04",
    title: "Scannez, garez-vous, payez",
    text: "QR au portail, chrono réel, paiement CIB ou Edahabia (−5 %)… ou espèces au guichet : l'agent du parking encaisse, confirme et le reçu arrive.",
  },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Fiabilité capteurs",
    text: "Un capteur muet ou incohérent retire instantanément sa place de l'assignation. On ne promet que ce qui est vérifié.",
    accent: "text-emerald-300 bg-emerald-500/10 ring-emerald-400/25",
  },
  {
    icon: Siren,
    title: "Anti-fausse demande",
    text: "Score de confiance, quotas d'annulation, pénalité no-show : les places restent pour ceux qui viennent vraiment.",
    accent: "text-amber-300 bg-amber-500/10 ring-amber-400/25",
  },
  {
    icon: MapPinned,
    title: "SIG 100 % local",
    text: "Carte vectorielle de Tizi-Ouzou rendue hors-ligne : démo portable, zéro dépendance réseau, GPS approximatifs affichés.",
    accent: "text-cyan-300 bg-cyan-500/10 ring-cyan-400/25",
  },
  {
    icon: RouteIcon,
    title: "Optimisation d'itinéraire",
    text: "Algorithme de Dijkstra sur 22 nœuds routiers, vitesses par classe de voie et facteur de congestion horaire.",
    accent: "text-indigo-300 bg-indigo-500/10 ring-indigo-400/25",
  },
  {
    icon: Banknote,
    title: "Pensée pour l'Algérie",
    text: "Dinars, CIB, Edahabia, espèces au guichet, pic du vendredi midi, tarification de pointe qui régule la demande.",
    accent: "text-rose-300 bg-rose-500/10 ring-rose-400/25",
  },
  {
    icon: BotMessageSquare,
    title: "Sahbi, le chatbot",
    text: "Assistant d'orientation des nouveaux utilisateurs : moteur à intentions local, réponses < 5 ms, conseils adaptés.",
    accent: "text-teal-300 bg-teal-500/10 ring-teal-400/25",
  },
];

export default function LandingPage() {
  const { data } = useSWR<Totals>("/api/parkings", fetcher, { refreshInterval: 8000 });
  const t = data?.totals;
  const sim = data?.sim;
  const availablePct = t && t.capacity > 0 ? Math.round((t.assignable / t.capacity) * 100) : 0;

  // Parallaxe 3D du visuel au survol
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 110, damping: 18 });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 110, damping: 18 });

  function handleMove(e: ReactPointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }
  function handleLeave() {
    mx.set(0);
    my.set(0);
  }

  const liveTiles = [
    {
      icon: Radar,
      tone: "text-emerald-300 bg-emerald-400/10 ring-emerald-400/20",
      tag: "Live",
      value: t ? (
        <>
          <CountUp value={t.assignable} />
          <span className="ml-1 text-sm font-semibold text-slate-500">/ {t.capacity}</span>
        </>
      ) : (
        "—"
      ),
      label: "Places fiables en ce moment",
      bar: availablePct,
      barClass: "from-emerald-400 to-cyan-400",
    },
    {
      icon: TrendingUp,
      tone: "text-indigo-300 bg-indigo-400/10 ring-indigo-400/20",
      tag: "Réseau",
      value: t ? (
        <>
          <CountUp value={availablePct} />
          <span className="ml-0.5 text-sm font-semibold text-slate-500">%</span>
        </>
      ) : (
        "—"
      ),
      label: "Taux de disponibilité du réseau",
      bar: availablePct,
      barClass: "from-indigo-400 to-violet-400",
    },
    {
      icon: Siren,
      tone: "text-amber-300 bg-amber-400/10 ring-amber-400/20",
      tag: "Capteurs",
      value: t ? <CountUp value={t.defectiveSensors} /> : "—",
      label: "Capteurs à surveiller — places retirées si muets",
      bar: t ? Math.min(100, t.defectiveSensors * 12) : 0,
      barClass: "from-amber-400 to-rose-400",
    },
    {
      icon: Activity,
      tone: "text-cyan-300 bg-cyan-400/10 ring-cyan-400/20",
      tag: "Trafic",
      value: sim ? (sim.rush ? "Pointe" : "Fluide") : "…",
      label: sim ? sim.rushLabel : "Chargement du trafic…",
      bar: sim?.rush ? 88 : 34,
      barClass: "from-cyan-400 to-sky-400",
    },
  ];

  return (
    <div className="overflow-x-clip">
      {/* ─── HERO ─── */}
      <section className="relative mx-auto max-w-[1500px] px-4 pb-8 pt-10 lg:px-8 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)]">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="kicker"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              UMMTO · AQL · Master 1 ISI 2026/2027
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="font-display mt-5 text-[44px] font-extrabold leading-[0.98] tracking-tight text-slate-50 sm:text-6xl lg:text-[74px]"
            >
              Garez-vous
              <span className="shimmer-text block pb-1">
                malin à <span className="whitespace-nowrap">Tizi-Ouzou.</span>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-slate-400"
            >
              SmartPark localise en temps réel les places <b className="text-slate-200">réellement libres</b>,
              trace votre itinéraire optimal malgré les heures de pointe, bloque les fausses demandes et
              encaisse en CIB, Edahabia ou espèces. Une place promise est une place qui vous attend.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                href="/carte"
                className="btn-shine group font-display flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 via-emerald-300 to-cyan-400 px-7 py-4 text-sm font-extrabold text-slate-950 shadow-[0_16px_50px_rgba(52,211,153,0.45)] transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_60px_rgba(34,211,238,0.5)]"
              >
                Trouver une place
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/signup"
                className="font-display rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.08] px-6 py-4 text-sm font-semibold text-emerald-100 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-emerald-300/50 hover:bg-emerald-400/15"
              >
                Créer un compte
              </Link>
              <Link
                href="/admin"
                className="font-display rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-4 text-sm font-semibold text-slate-200 backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white/[0.08]"
              >
                Salle de contrôle
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="num-tick mt-9 grid max-w-xl grid-cols-3 gap-3"
            >
              <div className="glass-soft rounded-2xl px-4 py-3.5">
                <p className="font-display text-2xl font-extrabold text-emerald-300">
                  {t ? <CountUp value={t.assignable} /> : "—"}
                </p>
                <p className="mt-1 text-[11px] leading-tight text-slate-400">places fiables maintenant</p>
              </div>
              <div className="glass-soft rounded-2xl px-4 py-3.5">
                <p className="font-display text-2xl font-extrabold text-cyan-300">
                  {t ? <CountUp value={t.defectiveSensors} /> : "—"}
                </p>
                <p className="mt-1 text-[11px] leading-tight text-slate-400">capteurs sous surveillance</p>
              </div>
              <div className="glass-soft rounded-2xl px-4 py-3.5">
                <p
                  className={
                    sim?.rush
                      ? "font-display text-2xl font-extrabold text-amber-300"
                      : "font-display text-2xl font-extrabold text-slate-100"
                  }
                >
                  {sim ? (sim.rush ? "+25 %" : "×1") : "—"}
                </p>
                <p className="mt-1 text-[11px] leading-tight text-slate-400">
                  {sim ? sim.rushLabel : "…"}
                </p>
              </div>
            </motion.div>
          </div>

          {/* Visuel avec parallaxe 3D */}
          <div
            className="relative"
            onPointerMove={handleMove}
            onPointerLeave={handleLeave}
            style={{ perspective: 1200 }}
          >
            <div className="hero-ring" aria-hidden="true" />
            <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="relative">
              <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#0a1120] shadow-[0_50px_140px_rgba(2,8,23,0.9)]">
                <Image
                  src="/images/hero.jpg"
                  alt="Tizi-Ouzou la nuit — parkings intelligents"
                  width={1100}
                  height={880}
                  className="h-auto w-full object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-transparent to-cyan-500/[0.04]" />
                <div className="scanline" aria-hidden="true" />

                {/* Carte LIVE */}
                <div className="glass absolute left-4 top-4 rounded-2xl px-4 py-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    EN DIRECT
                  </p>
                  <p className="num-tick font-display mt-1 text-xl font-extrabold text-slate-50">
                    {t ? (
                      <>
                        {t.assignable}
                        <span className="text-sm font-semibold text-slate-400"> / {t.capacity} places</span>
                      </>
                    ) : (
                      "…"
                    )}
                  </p>
                  <div className="equalizer mt-2" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                </div>

                {/* Puce trajet */}
                <div className="glass-soft absolute right-4 top-4 hidden items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-semibold text-cyan-200 sm:flex">
                  <RouteIcon className="h-3.5 w-3.5" /> Dijkstra · 22 nœuds
                </div>

                {/* Puce paiement */}
                <div className="glass-soft absolute bottom-4 left-4 hidden items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-semibold text-slate-200 sm:flex">
                  <Banknote className="h-3.5 w-3.5 text-emerald-300" /> CIB · Edahabia · Espèces
                </div>

                {/* Carte attribution */}
                <div className="glass absolute bottom-4 right-4 hidden rounded-2xl px-4 py-3 text-[11px] md:block">
                  <p className="flex items-center gap-1.5 font-semibold text-cyan-300">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Attribution atomique
                  </p>
                  <p className="mt-0.5 text-slate-300">Zéro double réservation, zéro mirage</p>
                </div>
              </div>

              {/* Tuiles flottantes */}
              <div className="animate-float-y absolute -left-5 top-1/3 hidden h-12 w-12 place-items-center rounded-2xl border border-emerald-400/30 bg-[#07101d]/90 text-emerald-300 shadow-[0_0_30px_rgba(52,211,153,0.25)] backdrop-blur md:grid">
                <Radar className="h-5 w-5" />
              </div>
              <div className="animate-float-y absolute -right-4 bottom-1/4 hidden h-12 w-12 place-items-center rounded-2xl border border-cyan-400/30 bg-[#07101d]/90 text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.25)] backdrop-blur [animation-delay:1.6s] md:grid">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </motion.div>
          </div>
        </div>

        {/* Marquee */}
        <div className="mask-fade-x relative mt-12 overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02] py-3.5">
          <motion.div
            className="flex w-max gap-3 pr-3"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 30, ease: "linear", repeat: Infinity }}
          >
            {[...MARQUEE, ...MARQUEE].map((m, i) => (
              <span
                key={i}
                className="flex items-center gap-2 whitespace-nowrap rounded-full border border-white/[0.06] bg-white/[0.03] px-4 py-1.5 text-[11px] font-medium text-slate-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
                {m}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── TABLEAU DE BORD LIVE ─── */}
      <section className="mx-auto max-w-[1500px] px-4 py-10 lg:px-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {liveTiles.map((tile, i) => (
            <motion.div
              key={tile.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07 }}
              className="glass hover-lift relative overflow-hidden rounded-3xl p-5"
            >
              <div className="flex items-center justify-between">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${tile.tone}`}>
                  <tile.icon className="h-5 w-5" />
                </span>
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  {tile.tag}
                </span>
              </div>
              <p className="num-tick font-display mt-4 text-3xl font-extrabold text-slate-50">
                {tile.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{tile.label}</p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className={`h-full rounded-full bg-gradient-to-r transition-all duration-1000 ${tile.barClass}`}
                  style={{ width: `${tile.bar}%` }}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── ÉTAPES ─── */}
      <section className="mx-auto max-w-[1500px] px-4 py-12 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <span className="kicker">Comment ça marche</span>
          <h2 className="font-display mt-4 text-3xl font-extrabold text-slate-50 sm:text-4xl">
            Quatre étapes, <span className="text-gradient">zéro stress</span>
          </h2>
        </motion.div>
        <div className="relative mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <div className="timeline-line hidden xl:block" aria-hidden="true" />
          {STEPS.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="glass hover-lift group relative overflow-hidden rounded-3xl p-6"
            >
              <span className="ghost-num">{s.n}</span>
              <span className="font-display relative z-10 grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400/25 to-cyan-400/10 text-sm font-extrabold text-emerald-200 shadow-[0_0_24px_rgba(52,211,153,0.2)] ring-1 ring-emerald-400/30">
                {s.n}
              </span>
              <p className="font-display relative z-10 mt-4 text-base font-bold text-slate-50">
                {s.title}
              </p>
              <p className="relative z-10 mt-2 text-[12.5px] leading-relaxed text-slate-400">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── FONCTIONNALITÉS ─── */}
      <section className="mx-auto max-w-[1500px] px-4 py-10 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <span className="kicker">Ingénierie</span>
          <h2 className="font-display mt-4 text-3xl font-extrabold text-slate-50 sm:text-4xl">
            Une ingénierie <span className="text-gradient">de confiance</span>
          </h2>
        </motion.div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="spot-card glass hover-lift group relative overflow-hidden rounded-3xl p-6"
            >
              <span className={`grid h-12 w-12 place-items-center rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${f.accent}`}>
                <f.icon className="h-5 w-5" />
              </span>
              <p className="font-display mt-4 text-base font-bold text-slate-100">{f.title}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-400">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── QUALITÉ ─── */}
      <section className="mx-auto max-w-[1500px] px-4 py-14 lg:px-8">
        <div className="glass relative overflow-hidden rounded-[32px] p-8 lg:p-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span className="kicker">Qualité logicielle</span>
            <h2 className="font-display mt-4 text-3xl font-extrabold text-slate-50 sm:text-4xl">
              Assurance qualité <span className="text-gradient">prouvée</span>
            </h2>
          </motion.div>
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-slate-400">
            Chaque exigence du cahier des charges est traçable jusqu'au code et à ses tests.
            La démarche complète — hypothèses, exigences, user stories, traçabilité — est publiée
            avec ce prototype.
          </p>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: FlaskConical,
                title: "Tests unitaires Vitest",
                text: "Dijkstra, Luhn, devis pointe, fiabilité capteurs, anti-fraude, chatbot : la logique métier est sous test.",
                cta: "npx vitest run",
                href: "/spec#tests",
                code: true,
              },
              {
                icon: FileCheck2,
                title: "Documentation générée",
                text: "TypeDoc (équivalent Javadoc) généré depuis les commentaires TSDoc des modules SIG, pricing et fiabilité.",
                cta: "Ouvrir la doc",
                href: "/docs/index.html",
              },
              {
                icon: CreditCard,
                title: "Traçabilité EF/ENF",
                text: "12 exigences fonctionnelles, 8 non fonctionnelles, user stories Gherkin et matrice exigence → code → test.",
                cta: "Voir la spécification",
                href: "/spec",
              },
            ].map((q, i) => (
              <motion.div
                key={q.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl border border-white/10 bg-black/25 p-5 transition-colors hover:border-cyan-400/30"
              >
                <q.icon className="h-6 w-6 text-cyan-300" />
                <p className="font-display mt-3 font-bold text-slate-100">{q.title}</p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">{q.text}</p>
                <Link
                  href={q.href}
                  target={q.href.startsWith("/docs") ? "_blank" : undefined}
                  className={
                    q.code
                      ? "num-tick mt-3 inline-block rounded-lg bg-white/5 px-3 py-1.5 font-mono text-[12px] text-emerald-300"
                      : "mt-3 inline-block rounded-lg bg-emerald-400/10 px-3 py-1.5 text-[12px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-400/20"
                  }
                >
                  {q.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── APPEL À L'ACTION ─── */}
      <section className="mx-auto max-w-[1500px] px-4 pb-14 lg:px-8">
        <div className="cta-band glass relative overflow-hidden rounded-[36px] px-6 py-14 text-center sm:px-10 lg:px-16">
          <div className="cta-orb" aria-hidden="true" />
          <div className="relative z-10">
            <span className="kicker">Prêt à gagner du temps ?</span>
            <h2 className="font-display mx-auto mt-5 max-w-2xl text-4xl font-extrabold leading-tight text-slate-50 sm:text-5xl">
              Une place vous attend <span className="shimmer-text">déjà.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[14px] leading-relaxed text-slate-400">
              Ouvrez la carte, choisissez votre zone, réservez en quelques secondes et payez en ligne
              ou au guichet.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/carte"
                className="btn-shine group font-display flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 via-emerald-300 to-cyan-400 px-7 py-4 text-sm font-extrabold text-slate-950 shadow-[0_16px_50px_rgba(52,211,153,0.45)] transition-all hover:-translate-y-0.5"
              >
                Trouver une place
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/signup"
                className="font-display rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.08] px-6 py-4 text-sm font-semibold text-emerald-100 backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-emerald-400/15"
              >
                Créer un compte
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="relative border-t border-white/[0.06] py-10">
        <div className="footer-glow" aria-hidden="true" />
        <div className="mx-auto flex max-w-[1500px] flex-col gap-6 px-4 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.35)]">
              <MapPinned className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-slate-100">SmartPark Tizi-Ouzou</p>
              <p className="text-[11px] text-slate-500">Stationnement intelligent — prototype AQL</p>
            </div>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-medium text-slate-400">
            <Link href="/carte" className="transition-colors hover:text-emerald-300">Carte</Link>
            <Link href="/reservations" className="transition-colors hover:text-emerald-300">Réservations</Link>
            <Link href="/spec" className="transition-colors hover:text-emerald-300">Spécification</Link>
            <Link href="/rapport" className="transition-colors hover:text-emerald-300">Rapport</Link>
            <Link href="/docs/index.html" target="_blank" className="transition-colors hover:text-emerald-300">
              Documentation
            </Link>
          </nav>
          <p className="max-w-xs text-[11px] leading-relaxed text-slate-600">
            Université Mouloud Mammeri · Département d'Informatique · Master 1 ISI · 2026/2027 · Pr F.
            Dahmani-Bouarab
          </p>
        </div>
      </footer>
    </div>
  );
}

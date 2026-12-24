"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, SendHorizonal, Sparkles, X } from "lucide-react";
import { postJSON } from "@/lib/client";
import Robot from "@/components/Robot";

interface Msg {
  role: "user" | "bot";
  text: string;
  chips?: string[];
}

type Phase = "hidden" | "flying" | "greeting" | "docking" | "docked";

/**
 * Assistant Sahbi. Au premier passage de la session, le robot cartoon vole
 * sur l'écran, atterrit, salue et dit bienvenue, puis rejoint son dock.
 */
export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [chips, setChips] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [talking, setTalking] = useState(false);
  const talkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Intro du robot
  const [phase, setPhase] = useState<Phase>("hidden");
  const [start, setStart] = useState({ x: 0, y: 0 });
  const [mid, setMid] = useState({ x: 0, y: 0 });
  const [landing, setLanding] = useState({ x: 0, y: 0 });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, open]);

  useEffect(() => {
    return () => {
      if (talkTimer.current) clearTimeout(talkTimer.current);
    };
  }, []);

  /** Garde la bouche animée pendant la durée de la réponse. */
  function speak(ms: number) {
    setTalking(true);
    if (talkTimer.current) clearTimeout(talkTimer.current);
    talkTimer.current = setTimeout(() => setTalking(false), ms);
  }

  useEffect(() => {
    // Calcul après le premier rendu (le robot reste caché une image).
    const raf = requestAnimationFrame(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dockRight = w >= 1024 ? 28 : 18;
      const dockBottom = w >= 1024 ? 28 : 96;
      const size = w >= 640 ? 112 : 92;
      const dockCenterX = w - dockRight - size / 2;
      const dockCenterY = h - dockBottom - size * 0.9;
      const landX = w * 0.5 - dockCenterX;
      const landY = h * 0.44 - dockCenterY;
      setLanding({ x: landX, y: landY });
      setMid({ x: landX - w * 0.2, y: landY - h * 0.24 });
      setStart({ x: -dockCenterX - 170, y: -dockCenterY - 140 });

      let seen = false;
      try {
        seen = sessionStorage.getItem("sp_robot_seen") === "1";
      } catch {
        seen = false;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (seen || reduce) {
        setPhase("docked");
      } else {
        try {
          sessionStorage.setItem("sp_robot_seen", "1");
        } catch {
          /* stockage indisponible : l'intro se rejoue, sans gravité */
        }
        setPhase("flying");
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Le robot dit bonjour puis rejoint son dock
  useEffect(() => {
    if (phase !== "greeting") return;
    const id = setTimeout(() => setPhase("docking"), 7000);
    return () => clearTimeout(id);
  }, [phase]);

  async function greet() {
    setTyping(true);
    setTalking(true);
    try {
      const res = await postJSON<{ text: string; chips: string[] }>("/api/chat", { message: "" });
      setTimeout(() => {
        setMsgs([{ role: "bot", text: res.text, chips: res.chips }]);
        setChips(res.chips);
        setTyping(false);
        speak(Math.max(1400, res.text.length * 24));
      }, 450);
    } catch {
      setTyping(false);
      setTalking(false);
    }
  }

  function toggle() {
    if (phase === "flying" || phase === "greeting") setPhase("docking");
    setOpen((o) => {
      if (!o && msgs.length === 0) void greet();
      return !o;
    });
  }

  function onAnimComplete() {
    if (phase === "flying") setPhase("greeting");
    else if (phase === "docking") setPhase("docked");
  }

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || typing) return;
    setMsgs((m) => [...m, { role: "user", text: clean }]);
    setInput("");
    setTyping(true);
    setTalking(true);
    try {
      const res = await postJSON<{ text: string; chips: string[] }>("/api/chat", { message: clean });
      setTimeout(() => {
        setMsgs((m) => [...m, { role: "bot", text: res.text, chips: res.chips }]);
        setChips(res.chips);
        setTyping(false);
        speak(Math.max(1400, res.text.length * 24));
      }, 600);
    } catch {
      setTyping(false);
      setTalking(false);
      setMsgs((m) => [...m, { role: "bot", text: "Oups, petit souci technique. Réessayez !" }]);
    }
  }

  const robotAnimate =
    phase === "hidden"
      ? { x: 0, y: 0, rotate: 0, scale: 0.6, opacity: 0 }
      : phase === "flying"
        ? {
            x: [start.x, mid.x, landing.x],
            y: [start.y, mid.y, landing.y],
            rotate: [-32, -12, 5],
            scale: [0.55, 0.86, 1.06],
            opacity: [0, 1, 1],
          }
        : phase === "greeting"
          ? { x: landing.x, y: landing.y, rotate: 0, scale: 1.16, opacity: 1 }
          : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 };

  const robotTransition =
    phase === "flying"
      ? { duration: 2.1, times: [0, 0.55, 1], ease: "easeInOut" as const, opacity: { duration: 0.35 } }
      : phase === "docking"
        ? { duration: 1.05, ease: [0.65, 0, 0.35, 1] as const }
        : { duration: 0.35, ease: "easeOut" as const };

  const showBubble = phase === "greeting";

  return (
    <>
      {/* Robot mascotte + bulle de bienvenue */}
      <div
        className="fixed right-[18px] bottom-24 z-[55] print:hidden lg:right-7 lg:bottom-7"
        style={{ pointerEvents: "none" }}
      >
        <motion.div
          className="relative"
          initial={{ opacity: 0 }}
          animate={robotAnimate}
          transition={robotTransition}
          onAnimationComplete={onAnimComplete}
          style={{ pointerEvents: phase === "hidden" ? "none" : "auto" }}
        >
          <AnimatePresence>
            {showBubble && (
              <motion.div
                initial={{ opacity: 0, scale: 0.4, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.6, y: 10 }}
                transition={{ type: "spring", stiffness: 340, damping: 18 }}
                className="font-display absolute bottom-[calc(100%+18px)] left-1/2 -ml-[116px] w-[232px] rounded-[22px] border-2 border-emerald-300/80 bg-[#f0fdfa] px-4 py-3 text-left text-slate-900 shadow-[0_18px_50px_rgba(2,8,23,0.6),0_0_0_6px_rgba(52,211,153,0.12)] sm:-ml-[131px] sm:w-[262px]"
              >
                <p className="text-[15px] font-extrabold leading-tight text-slate-900">
                  Welcome to <span className="text-emerald-600">SmartPark</span> !
                </p>
                <p className="mt-1 font-sans text-[11px] leading-snug text-slate-600">
                  Moi, c&apos;est <b>Sahbi</b> 🤖 — cliquez sur le robot pour discuter.
                </p>
                <span className="absolute -bottom-[9px] left-1/2 -ml-2 h-4 w-4 rotate-45 rounded-[3px] border-b-2 border-r-2 border-emerald-300/80 bg-[#f0fdfa]" />
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            animate={
              phase === "greeting"
                ? { y: [0, -9, 0], rotate: [-2, 2, -2] }
                : phase === "flying"
                  ? { y: [0, -5, 0] }
                  : { y: [0, -6, 0] }
            }
            transition={{
              duration: phase === "greeting" ? 1.8 : 3.2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <button
              onClick={toggle}
              aria-label="Assistant Sahbi — robot"
              className="group relative block w-[92px] cursor-pointer sm:w-[112px]"
            >
              <span className="pointer-events-none absolute inset-x-3 bottom-2 -z-10 h-3 rounded-full bg-emerald-400/40 blur-md transition group-hover:bg-cyan-400/50" />
              <Robot
                className="h-auto w-full drop-shadow-[0_14px_22px_rgba(2,8,23,0.55)] transition-transform duration-200 group-hover:scale-105"
                waving={phase === "greeting"}
                flying={phase === "flying"}
                talking={talking || phase === "greeting"}
              />
            </button>
          </motion.div>
        </motion.div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="glass fixed right-4 bottom-[228px] z-50 flex h-[460px] w-[calc(100vw-32px)] max-w-[380px] flex-col overflow-hidden rounded-3xl shadow-2xl print:hidden lg:right-6 lg:bottom-[152px]"
          >
            {/* En-tête */}
            <div className="flex items-center gap-3 border-b border-white/5 bg-white/[0.03] px-4 py-3">
              <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400/25 to-cyan-400/15 ring-1 ring-emerald-400/40">
                <Robot className="h-10 w-10 -translate-y-0.5" talking={talking} />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0b1120] bg-emerald-400" />
              </span>
              <div className="flex-1">
                <p className="font-display text-sm font-semibold text-slate-100">
                  Sahbi <span className="text-emerald-300">·</span> Assistant
                </p>
                <p className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Sparkles className="h-3 w-3 text-emerald-400" />
                  Orientation nouveaux utilisateurs — en ligne
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Fermer l'assistant"
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {msgs.length === 0 && !typing && (
                <div className="glass-soft max-w-[88%] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-300">
                  <span className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-emerald-300" /> Bonjour ! Posez votre question à Sahbi.
                  </span>
                </div>
              )}
              {msgs.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
                >
                  <div
                    className={
                      m.role === "user"
                        ? "max-w-[85%] rounded-2xl rounded-br-sm bg-emerald-400/15 px-3.5 py-2.5 text-[13px] text-emerald-100"
                        : "glass-soft max-w-[88%] whitespace-pre-line rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-200"
                    }
                  >
                    {m.text}
                  </div>
                </motion.div>
              ))}
              {typing && (
                <div className="flex justify-start">
                  <div className="glass-soft flex gap-1.5 rounded-2xl rounded-bl-sm px-4 py-3">
                    {[0, 1, 2].map((d) => (
                      <motion.span
                        key={d}
                        className="h-1.5 w-1.5 rounded-full bg-emerald-300"
                        animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                        transition={{ repeat: Infinity, duration: 0.9, delay: d * 0.15 }}
                      />
                    ))}
                  </div>
                </div>
              )}
              {!typing && chips.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {chips.map((c) => (
                    <button
                      key={c}
                      onClick={() => void send(c)}
                      className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-medium text-emerald-200 transition-colors hover:bg-emerald-400/20"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Saisie */}
            <form
              className="flex items-center gap-2 border-t border-white/5 p-3"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Posez votre question…"
                className="h-10 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 text-[13px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-400/40"
              />
              <button
                type="submit"
                className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 transition-transform hover:scale-105"
                aria-label="Envoyer"
              >
                <SendHorizonal className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

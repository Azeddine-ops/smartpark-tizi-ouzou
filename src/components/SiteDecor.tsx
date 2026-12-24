"use client";

import { useEffect, useRef } from "react";

/** Générateur pseudo-aléatoire déterministe : même rendu serveur et navigateur. */
function makeRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const rand = makeRandom(2026);
const SPARKS = Array.from({ length: 36 }, (_, i) => ({
  left: `${(rand() * 100).toFixed(2)}%`,
  top: `${(rand() * 100).toFixed(2)}%`,
  size: 2 + Math.floor(rand() * 3),
  delay: `${(rand() * 8).toFixed(2)}s`,
  dur: `${(4 + rand() * 6).toFixed(2)}s`,
  cyan: i % 3 === 0,
}));

const SHOOTING = [
  { left: "6%", top: "14%", delay: "0s", dur: "9s" },
  { left: "28%", top: "6%", delay: "4s", dur: "11s" },
  { left: "52%", top: "20%", delay: "7s", dur: "13s" },
];

// Constellation « réseau de capteurs » : nœuds et liaisons déterministes
const NET_NODES = Array.from({ length: 20 }, () => ({
  x: 50 + rand() * 1340,
  y: 50 + rand() * 800,
}));
const NET_EDGES: Array<[number, number]> = [];
for (let i = 0; i < NET_NODES.length; i++) {
  for (let j = i + 1; j < NET_NODES.length; j++) {
    const dx = NET_NODES[i].x - NET_NODES[j].x;
    const dy = NET_NODES[i].y - NET_NODES[j].y;
    if (dx * dx + dy * dy < 230 * 230) NET_EDGES.push([i, j]);
  }
}

/**
 * Décor animé global : aurores, rubans, radar, grille en perspective,
 * traînées lumineuses, étoiles filantes, filigrane, halo du curseur
 * et barre de progression de lecture.
 */
export default function SiteDecor() {
  const glowRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (!glowRef.current) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        glowRef.current?.style.setProperty("--x", `${e.clientX}px`);
        glowRef.current?.style.setProperty("--y", `${e.clientY}px`);
        glowRef.current?.classList.add("on");
      });
    };
    const onLeave = () => glowRef.current?.classList.remove("on");

    if (fine && !reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <div className="scroll-bar" ref={barRef} aria-hidden="true" />
      <div className="cursor-glow" ref={glowRef} aria-hidden="true" />
      <div className="site-bg" aria-hidden="true">
        <div className="rays" />
        <div className="mesh" />
        <span className="aurora aurora-1" />
        <span className="aurora aurora-2" />
        <span className="aurora aurora-3" />
        <span className="aurora aurora-4" />
        <span className="aurora aurora-5" />
        <span className="ribbon ribbon-1" />
        <span className="ribbon ribbon-2" />
        <div className="radar">
          <span className="radar-blip radar-blip-1" />
          <span className="radar-blip radar-blip-2" />
        </div>
        <div className="watermark">P</div>
        <div className="horizon" />
        <div className="floor" />
        <svg className="constellation" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          {NET_EDGES.map(([a, b], i) => (
            <line
              key={`e-${i}`}
              className="net-edge"
              x1={NET_NODES[a].x}
              y1={NET_NODES[a].y}
              x2={NET_NODES[b].x}
              y2={NET_NODES[b].y}
              style={{ animationDelay: `${-(i % 7)}s` }}
            />
          ))}
          {NET_NODES.map((n, i) => (
            <circle
              key={`n-${i}`}
              className="net-node"
              cx={n.x}
              cy={n.y}
              r={2.4}
              style={{ animationDelay: `${-((i * 0.45) % 3.6)}s` }}
            />
          ))}
        </svg>
        <svg className="trails" viewBox="0 0 1440 900" preserveAspectRatio="none">
          <path className="trail trail-1" d="M-80 740 C 320 640, 560 820, 1520 540" />
          <path className="trail trail-2" d="M-80 280 C 420 180, 900 400, 1520 120" />
          <path className="trail trail-3" d="M-80 560 C 420 500, 860 700, 1520 860" />
        </svg>
        {SHOOTING.map((s, i) => (
          <span
            key={i}
            className="shooting"
            style={{
              left: s.left,
              top: s.top,
              animationDelay: s.delay,
              animationDuration: s.dur,
            }}
          />
        ))}
        <div className="sparks">
          {SPARKS.map((s, i) => (
            <span
              key={i}
              className="spark"
              style={{
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                background: s.cyan ? "#67e8f9" : "#a7f3d0",
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            />
          ))}
        </div>
        <div className="vignette" />
      </div>
      <div className="top-beam" aria-hidden="true" />
    </>
  );
}

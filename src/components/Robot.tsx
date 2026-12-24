interface RobotProps {
  className?: string;
  /** Lève le bras droit pour dire bonjour. */
  waving?: boolean;
  /** Allume la grande flamme du réacteur pendant le vol. */
  flying?: boolean;
  /** Anime la bouche pendant que Sahbi parle. */
  talking?: boolean;
}

/**
 * Sahbi, la mascotte robot cartoon de SmartPark (SVG animé).
 */
export default function Robot({ className, waving = false, flying = false, talking = false }: RobotProps) {
  return (
    <svg viewBox="0 0 160 200" className={className} role="img" aria-label="Sahbi le robot">
      <defs>
        <linearGradient id="rb-head" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#b6f2e4" />
        </linearGradient>
        <linearGradient id="rb-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4fffc" />
          <stop offset="1" stopColor="#8fe3cf" />
        </linearGradient>
        <linearGradient id="rb-accent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6ee7b7" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id="rb-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d2135" />
          <stop offset="1" stopColor="#050f1b" />
        </linearGradient>
        <linearGradient id="rb-flame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#67e8f9" />
          <stop offset="0.55" stopColor="#34d399" />
          <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="rb-antenna" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fef9c3" />
          <stop offset="0.5" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#f59e0b" />
        </radialGradient>
      </defs>

      {/* Flamme du réacteur */}
      <g className="robot-thruster">
        <path
          d="M68 160 C64 176, 74 184, 80 196 C86 184, 96 176, 92 160 Z"
          fill="url(#rb-flame)"
          opacity={flying ? 1 : 0.75}
        />
        <path
          d="M74 160 C72 170, 77 176, 80 183 C83 176, 88 170, 86 160 Z"
          fill="#ecfeff"
          opacity={flying ? 0.95 : 0.6}
        />
      </g>

      {/* Antenne */}
      <line x1="80" y1="36" x2="80" y2="20" stroke="#0b1f2a" strokeWidth="4" strokeLinecap="round" />
      <circle className="robot-antenna-ring" cx="80" cy="14" r="8" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
      <circle cx="80" cy="14" r="8" fill="url(#rb-antenna)" stroke="#0b1f2a" strokeWidth="3.5" />
      <circle cx="77.5" cy="11.5" r="2" fill="#fffbeb" opacity="0.85" />

      {/* Oreilles */}
      <rect x="28" y="48" width="14" height="24" rx="7" fill="url(#rb-accent)" stroke="#0b1f2a" strokeWidth="4" />
      <rect x="118" y="48" width="14" height="24" rx="7" fill="url(#rb-accent)" stroke="#0b1f2a" strokeWidth="4" />

      {/* Tête */}
      <rect x="40" y="30" width="80" height="62" rx="24" fill="url(#rb-head)" stroke="#0b1f2a" strokeWidth="4" />
      <ellipse cx="58" cy="40" rx="12" ry="4" fill="#ffffff" opacity="0.75" />

      {/* Visage */}
      <rect x="50" y="40" width="60" height="42" rx="17" fill="url(#rb-face)" stroke="#0b1f2a" strokeWidth="3" />
      <rect x="52.5" y="42.5" width="55" height="37" rx="14.5" fill="none" stroke="rgba(34,211,238,0.35)" strokeWidth="1.5" />

      {/* Yeux */}
      <g className="robot-eye">
        <ellipse cx="66" cy="58" rx="7" ry="9.5" fill="#67e8f9" />
        <circle cx="63.5" cy="54.5" r="2.4" fill="#ffffff" />
      </g>
      <g className="robot-eye">
        <ellipse cx="94" cy="58" rx="7" ry="9.5" fill="#67e8f9" />
        <circle cx="91.5" cy="54.5" r="2.4" fill="#ffffff" />
      </g>
      {/* Joues */}
      <circle cx="57" cy="71" r="4.5" fill="#fb7185" opacity="0.55" />
      <circle cx="103" cy="71" r="4.5" fill="#fb7185" opacity="0.55" />
      {/* Bouche : sourire au repos, bouche grande ouverte qui bouge quand Sahbi parle */}
      {talking ? (
        <g className="robot-mouth-talk">
          <path d="M67 65 Q80 62 93 65 Q93 83 80 85 Q67 83 67 65 Z" fill="#67e8f9" />
          <ellipse cx="80" cy="74" rx="6" ry="4" fill="#0a1a2b" opacity="0.85" />
        </g>
      ) : (
        <path d="M68 67 Q80 80 92 67" stroke="#67e8f9" strokeWidth="4" fill="none" strokeLinecap="round" />
      )}

      {/* Cou */}
      <rect x="71" y="90" width="18" height="12" rx="5" fill="#0b1f2a" />

      {/* Corps */}
      <rect x="44" y="98" width="72" height="58" rx="22" fill="url(#rb-body)" stroke="#0b1f2a" strokeWidth="4" />
      <ellipse cx="62" cy="106" rx="11" ry="3.5" fill="#ffffff" opacity="0.7" />
      {/* Panneau poitrine */}
      <rect x="58" y="110" width="44" height="32" rx="12" fill="url(#rb-face)" stroke="#0b1f2a" strokeWidth="3" />
      <text
        x="80"
        y="134"
        textAnchor="middle"
        fontFamily="Sora, Inter, sans-serif"
        fontSize="24"
        fontWeight="800"
        fill="#34d399"
      >
        P
      </text>
      <circle cx="65" cy="117" r="2" fill="#67e8f9" />
      <circle cx="95" cy="117" r="2" fill="#fb7185" opacity="0.9" />

      {/* Bras gauche (pendant) */}
      <rect x="26" y="104" width="15" height="38" rx="7.5" fill="url(#rb-body)" stroke="#0b1f2a" strokeWidth="4" />
      <circle cx="33.5" cy="145" r="9" fill="url(#rb-accent)" stroke="#0b1f2a" strokeWidth="3.5" />

      {/* Bras droit (levé pour saluer) */}
      <g className={waving ? "robot-arm-wave" : undefined}>
        <rect x="117" y="74" width="15" height="38" rx="7.5" fill="url(#rb-body)" stroke="#0b1f2a" strokeWidth="4" />
        <circle cx="124.5" cy="68" r="9.5" fill="url(#rb-accent)" stroke="#0b1f2a" strokeWidth="3.5" />
        <circle cx="121.5" cy="65" r="2.2" fill="#ffffff" opacity="0.8" />
      </g>

      {/* Pieds */}
      <rect x="54" y="152" width="20" height="12" rx="6" fill="url(#rb-accent)" stroke="#0b1f2a" strokeWidth="3.5" />
      <rect x="86" y="152" width="20" height="12" rx="6" fill="url(#rb-accent)" stroke="#0b1f2a" strokeWidth="3.5" />
    </svg>
  );
}

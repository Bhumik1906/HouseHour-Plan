/**
 * High-craft static SVG poster for the fluted jade espresso/latte cup.
 * Paints immediately at 0ms JS before Three.js initializes on interaction or mount.
 * Preserves 44-rib fluted silhouette aesthetic, ivory lip, gold bands, swept handle,
 * matching saucer, and heart rosetta crema.
 */
export function CupPosterSvg({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="cup-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#020b09" stopOpacity="0.68" />
          <stop offset="70%" stopColor="#020b09" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#020b09" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="jade-body" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#5b8a77" />
          <stop offset="28%" stopColor="#375d4e" />
          <stop offset="72%" stopColor="#1e3c33" />
          <stop offset="100%" stopColor="#0f2520" />
        </linearGradient>
        <linearGradient id="jade-saucer" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4c7866" />
          <stop offset="45%" stopColor="#2c4f42" />
          <stop offset="100%" stopColor="#122b25" />
        </linearGradient>
        <linearGradient id="gold-trim" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f6e3ba" />
          <stop offset="50%" stopColor="#d8b56c" />
          <stop offset="100%" stopColor="#9c7a38" />
        </linearGradient>
        <radialGradient id="coffee-crema" cx="42%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#9b663e" />
          <stop offset="68%" stopColor="#62381c" />
          <stop offset="100%" stopColor="#3d210f" />
        </radialGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="212" cy="306" rx="134" ry="30" fill="url(#cup-shadow)" />

      {/* Saucer */}
      <g transform="rotate(-3 210 268)">
        <ellipse cx="206" cy="274" rx="126" ry="32" fill="url(#jade-saucer)" stroke="#0d221d" strokeWidth="1" />
        <ellipse cx="206" cy="268" rx="125" ry="29" fill="#2b4f41" stroke="url(#gold-trim)" strokeWidth="2.2" />
        <ellipse cx="206" cy="268" rx="84" ry="18" fill="#18342b" stroke="#3c6656" strokeWidth="1" />
      </g>

      {/* Swept jade handle */}
      <path
        d="M286 168 C332 162, 344 218, 286 236"
        fill="none"
        stroke="url(#jade-body)"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d="M286 168 C332 162, 344 218, 286 236"
        fill="none"
        stroke="url(#gold-trim)"
        strokeWidth="1.6"
        strokeOpacity="0.6"
        strokeLinecap="round"
      />

      {/* Cup body */}
      <path
        d="M116 144 C116 218, 134 264, 152 271 L260 271 C278 264, 296 218, 296 144 Z"
        fill="url(#jade-body)"
      />
      {/* Fluted fine vertical ribs */}
      {Array.from({ length: 17 }, (_, i) => {
        const x = 128 + i * 9.8;
        const t = (i - 8) / 8;
        const curve = t * 14;
        return (
          <path
            key={i}
            d={`M${x} 152 C${x + curve * 0.15} 205, ${x + curve * 0.6} 248, ${x + curve * 0.85} 269`}
            stroke={i < 7 ? "#8ab4a1" : "#0b1e1a"}
            strokeOpacity={i < 7 ? 0.24 : 0.26}
            strokeWidth="1.2"
          />
        );
      })}

      {/* Foot gold band */}
      <path d="M150 264 Q206 278 262 264" stroke="url(#gold-trim)" strokeWidth="2.8" fill="none" />
      {/* Upper gold band */}
      <path d="M118 158 Q206 184 294 158" stroke="url(#gold-trim)" strokeWidth="2.6" fill="none" />

      {/* Ivory rim */}
      <ellipse cx="206" cy="144" rx="90" ry="26" fill="#f3eee1" stroke="url(#gold-trim)" strokeWidth="2" />
      {/* Coffee liquid */}
      <ellipse cx="206" cy="146" rx="81" ry="21.5" fill="url(#coffee-crema)" />
      {/* Heart rosetta crema art */}
      <g transform="translate(206 145) scale(1 0.42)">
        <path
          d="M0 24 C-26 6, -34 -14, -16 -22 C-4 -27, 0 -14, 0 -10 C0 -14, 4 -27, 16 -22 C34 -14, 26 6, 0 24 Z"
          fill="#efe5d1"
          fillOpacity="0.92"
        />
        <path
          d="M0 16 C-16 4, -22 -8, -10 -14 C-3 -17, 0 -9, 0 -6 C0 -9, 3 -17, 10 -14 C22 -8, 16 4, 0 16 Z"
          fill="#8c5833"
          fillOpacity="0.28"
        />
        <path d="M0 -18 L0 26" stroke="#7d4a26" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.45" />
      </g>

      {/* Subtle glazed highlight */}
      <path
        d="M134 166 C135 205, 144 238, 158 256"
        stroke="#e6f2ec"
        strokeOpacity="0.22"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

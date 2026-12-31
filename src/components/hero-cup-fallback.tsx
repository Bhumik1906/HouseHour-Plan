/**
 * Upgraded wide, tilted fluted jade cup poster with layered latte rosetta,
 * broad matching saucer (~86% of square), warm upper-left key light,
 * deep contact shadow, and delicate 44-rib optical fluting.
 *
 * Paints immediately at 0ms JS before Three.js or Canvas 2D initializes.
 * Note: HouseHour-Premium-Concept.html was not present in the workspace to extract
 * its embedded WebP; this authored SVG matches the prompt's framing, tilt and lighting.
 */
export function CupPosterSvg({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="hh-key-glow" cx="34%" cy="32%" r="62%">
          <stop offset="0%" stopColor="#80b09b" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#081f1c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hh-contact-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#020a08" stopOpacity="0.78" />
          <stop offset="56%" stopColor="#020a08" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#020a08" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hh-jade-cup" x1="6%" y1="12%" x2="96%" y2="80%">
          <stop offset="0%" stopColor="#6ea18c" />
          <stop offset="22%" stopColor="#436f5e" />
          <stop offset="55%" stopColor="#264b3e" />
          <stop offset="84%" stopColor="#143129" />
          <stop offset="100%" stopColor="#0b201b" />
        </linearGradient>
        <linearGradient id="hh-jade-saucer" x1="4%" y1="10%" x2="96%" y2="88%">
          <stop offset="0%" stopColor="#5e8f7b" />
          <stop offset="32%" stopColor="#355c4e" />
          <stop offset="72%" stopColor="#19372e" />
          <stop offset="100%" stopColor="#0c201b" />
        </linearGradient>
        <linearGradient id="hh-gold-rim" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fbf0d5" />
          <stop offset="32%" stopColor="#e8c882" />
          <stop offset="68%" stopColor="#c9a255" />
          <stop offset="100%" stopColor="#8b6b2e" />
        </linearGradient>
        <radialGradient id="hh-crema-pool" cx="38%" cy="34%" r="64%">
          <stop offset="0%" stopColor="#a86d3e" />
          <stop offset="48%" stopColor="#724120" />
          <stop offset="82%" stopColor="#4c2811" />
          <stop offset="100%" stopColor="#321909" />
        </radialGradient>
        <linearGradient id="hh-glaze-spec" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#eef7f2" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#eef7f2" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hh-cup-well" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0e2620" />
          <stop offset="100%" stopColor="#264b3e" />
        </linearGradient>
      </defs>

      {/* Directional warm afternoon key pool */}
      <circle cx="268" cy="280" r="245" fill="url(#hh-key-glow)" />

      {/* Ground contact shadow anchored under the tilted saucer */}
      <ellipse
        cx="284"
        cy="394"
        rx="222"
        ry="52"
        fill="url(#hh-contact-shadow)"
        transform="rotate(-4.5 284 394)"
      />

      {/* Tilted sculptural composition matching V2 yaw 0.19 / elev 0.53 / roll 0.095 */}
      <g transform="translate(274 294) rotate(-5.2)">
        {/* Broad matching jade saucer (~86% of stage width) */}
        <ellipse
          cx="0"
          cy="86"
          rx="228"
          ry="64"
          fill="url(#hh-jade-saucer)"
          stroke="#0a1c17"
          strokeWidth="1.5"
        />
        {/* Saucer outer gold trim */}
        <ellipse
          cx="0"
          cy="78"
          rx="224"
          ry="58"
          fill="#2b5043"
          stroke="url(#hh-gold-rim)"
          strokeWidth="3.2"
        />
        {/* Saucer inner specular rim */}
        <ellipse
          cx="0"
          cy="76"
          rx="212"
          ry="52"
          fill="none"
          stroke="#89b8a4"
          strokeOpacity="0.22"
          strokeWidth="2"
        />
        {/* Saucer well */}
        <ellipse
          cx="0"
          cy="76"
          rx="132"
          ry="30"
          fill="url(#hh-cup-well)"
          stroke="#3e6a59"
          strokeWidth="1.4"
        />

        {/* Swept jade handle with gold spine highlight */}
        <path
          d="M126 -64 C202 -74, 218 14, 122 36"
          fill="none"
          stroke="url(#hh-jade-cup)"
          strokeWidth="26"
          strokeLinecap="round"
        />
        <path
          d="M126 -64 C202 -74, 218 14, 122 36"
          fill="none"
          stroke="#0c201b"
          strokeOpacity="0.35"
          strokeWidth="10"
          strokeLinecap="round"
          transform="translate(-1 5)"
        />
        <path
          d="M128 -68 C198 -78, 212 8, 124 30"
          fill="none"
          stroke="url(#hh-gold-rim)"
          strokeWidth="2.4"
          strokeOpacity="0.72"
          strokeLinecap="round"
        />

        {/* Cup outer body */}
        <path
          d="M-142 -96 C-142 6, -116 64, -84 78 L84 78 C116 64, 142 6, 142 -96 Z"
          fill="url(#hh-jade-cup)"
        />

        {/* Fine optical fluting (28 visible front ribs echoing 44 full-circle flutes) */}
        {Array.from({ length: 29 }, (_, i) => {
          const u = (i - 14) / 14;
          const xTop = u * 132;
          const xBot = u * 80;
          const isLit = u < -0.15;
          const strength = Math.max(0.08, 0.28 - Math.abs(u) * 0.14);
          return (
            <path
              key={i}
              d={`M${xTop.toFixed(1)} -80 C${(xTop * 0.98).toFixed(1)} -12, ${(xBot * 1.18).toFixed(1)} 48, ${xBot.toFixed(1)} 75`}
              stroke={isLit ? "#9cc8b4" : "#071713"}
              strokeOpacity={strength.toFixed(2)}
              strokeWidth={isLit ? "1.6" : "2"}
            />
          );
        })}

        {/* Broad upper-left glazed specular reflection */}
        <path
          d="M-112 -64 C-110 0, -96 44, -74 64"
          stroke="url(#hh-glaze-spec)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M-92 -66 C-90 -6, -78 36, -60 58"
          stroke="#f3faf6"
          strokeOpacity="0.16"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Foot gold ring */}
        <path
          d="M-86 68 Q0 92 86 68"
          stroke="url(#hh-gold-rim)"
          strokeWidth="3.8"
          fill="none"
        />
        {/* Upper gold collar band */}
        <path
          d="M-141 -74 Q0 -34 141 -74"
          stroke="url(#hh-gold-rim)"
          strokeWidth="3.4"
          fill="none"
        />

        {/* Rounded ivory porcelain lip */}
        <ellipse
          cx="0"
          cy="-96"
          rx="142"
          ry="44"
          fill="#f5f0e3"
          stroke="url(#hh-gold-rim)"
          strokeWidth="2.8"
        />
        {/* Inner rim lip depth */}
        <ellipse
          cx="0"
          cy="-93"
          rx="131"
          ry="37.5"
          fill="#d9cdb8"
        />
        {/* Coffee crema surface */}
        <ellipse
          cx="0"
          cy="-90"
          rx="127"
          ry="34.5"
          fill="url(#hh-crema-pool)"
        />
        {/* Subtle crema halo ring */}
        <ellipse
          cx="0"
          cy="-90"
          rx="121"
          ry="31.5"
          fill="none"
          stroke="#b98352"
          strokeOpacity="0.34"
          strokeWidth="3"
        />

        {/* Layered heart rosetta latte art */}
        <g transform="translate(-2 -90) scale(1.12 0.39)">
          {/* Base leaf wings */}
          <path
            d="M0 54 C-40 34, -56 12, -32 -2 C-16 -10, -4 6, 0 14 C4 6, 16 -10, 32 -2 C56 12, 40 34, 0 54 Z"
            fill="#f2e7d3"
            fillOpacity="0.72"
          />
          {/* Outer tulip heart */}
          <path
            d="M0 38 C-34 14, -46 -18, -22 -30 C-7 -37, 0 -18, 0 -12 C0 -18, 7 -37, 22 -30 C46 -18, 34 14, 0 38 Z"
            fill="#f6efe0"
            fillOpacity="0.94"
          />
          {/* Crema inner ribbon */}
          <path
            d="M0 24 C-20 8, -28 -10, -14 -18 C-4 -23, 0 -12, 0 -7 C0 -12, 4 -23, 14 -18 C28 -10, 20 8, 0 24 Z"
            fill="#8a542d"
            fillOpacity="0.36"
          />
          {/* Inner cream heart core */}
          <path
            d="M0 14 C-12 4, -17 -6, -8 -12 C-2 -15, 0 -7, 0 -4 C0 -7, 2 -15, 8 -12 C17 -6, 12 4, 0 14 Z"
            fill="#fbf5e8"
            fillOpacity="0.96"
          />
          {/* Drawn rosetta center line */}
          <path
            d="M0 -30 L0 48"
            stroke="#6d3e1e"
            strokeOpacity="0.42"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>

        {/* Tiny crema highlight gloss */}
        <path
          d="M-78 -98 C-54 -110, -18 -113, 16 -110"
          stroke="#fdebd0"
          strokeOpacity="0.22"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

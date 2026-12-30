/**
 * Fine-line editorial SVG linking a café counter, phone screen, and return pass.
 * Inspired by clean hairline technical illustration principles.
 */
export function CounterPhonePassSvg() {
  return (
    <figure className="w-full" aria-label="Flow from café counter to phone to Wednesday return pass">
      <svg
        viewBox="0 0 720 190"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto text-[var(--ink)]"
        role="img"
        aria-labelledby="hairline-diagram-title"
      >
        <title id="hairline-diagram-title">
          Fine-line illustration connecting a paid coffee at the café counter, a saved phone pass, and a Wednesday return visit.
        </title>

        {/* Baseline hairline */}
        <line x1="28" y1="150" x2="692" y2="150" stroke="#DDD8CE" strokeWidth="1" />

        {/* 1. Café counter + coffee cup */}
        <g transform="translate(56, 36)">
          <rect x="6" y="72" width="116" height="42" rx="1" stroke="#181A18" strokeWidth="1.25" fill="#FAF9F6" />
          <line x1="0" y1="72" x2="128" y2="72" stroke="#181A18" strokeWidth="1.5" />
          {/* Espresso cup */}
          <path d="M28 50 h30 v14 a8 8 0 0 1 -8 8 h-14 a8 8 0 0 1 -8 -8 z" stroke="#181A18" strokeWidth="1.25" fill="#FAF9F6" />
          <path d="M58 53 h5 a5 5 0 0 1 0 10 h-5" stroke="#181A18" strokeWidth="1.25" />
          {/* Small counter cue card */}
          <rect x="78" y="42" width="32" height="30" rx="1" stroke="#204C3B" strokeWidth="1.25" fill="#EBF1ED" />
          <line x1="84" y1="51" x2="104" y2="51" stroke="#204C3B" strokeWidth="1.1" />
          <line x1="84" y1="57" x2="100" y2="57" stroke="#204C3B" strokeWidth="1.1" />
          <line x1="84" y1="63" x2="96" y2="63" stroke="#204C3B" strokeWidth="1.1" />
        </g>

        {/* Connector 1 -> 2 */}
        <line x1="202" y1="98" x2="294" y2="98" stroke="#204C3B" strokeWidth="1" strokeDasharray="3 4" />
        <path d="M289 93 L296 98 L289 103" stroke="#204C3B" strokeWidth="1.25" fill="none" />

        {/* 2. Phone with sample pass */}
        <g transform="translate(316, 22)">
          <rect x="8" y="4" width="76" height="124" rx="10" stroke="#181A18" strokeWidth="1.35" fill="#FAF9F6" />
          <line x1="34" y1="15" x2="58" y2="15" stroke="#C4BDB0" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="18" y="28" width="56" height="72" rx="2" stroke="#204C3B" strokeWidth="1.15" fill="#EBF1ED" />
          <text x="46" y="46" textAnchor="middle" fill="#204C3B" fontSize="8" fontWeight="600" letterSpacing="0.06em">
            WED PASS
          </text>
          <line x1="26" y1="55" x2="66" y2="55" stroke="#204C3B" strokeWidth="0.8" />
          <text x="46" y="70" textAnchor="middle" fill="#181A18" fontSize="9" fontWeight="600">
            2–5 pm
          </text>
          <text x="46" y="83" textAnchor="middle" fill="#4F544E" fontSize="7.5">
            6 Jan 2027
          </text>
          <circle cx="46" cy="114" r="3" stroke="#C4BDB0" strokeWidth="1" />
        </g>

        {/* Connector 2 -> 3 */}
        <line x1="422" y1="98" x2="514" y2="98" stroke="#204C3B" strokeWidth="1" strokeDasharray="3 4" />
        <path d="M509 93 L516 98 L509 103" stroke="#204C3B" strokeWidth="1.25" fill="none" />

        {/* 3. Return pass stub */}
        <g transform="translate(534, 44)">
          <path
            d="M4 10 h136 v26 a8 8 0 0 0 0 16 v26 h-136 v-26 a8 8 0 0 0 0 -16 z"
            stroke="#181A18"
            strokeWidth="1.25"
            fill="#FAF9F6"
          />
          <line x1="98" y1="10" x2="98" y2="78" stroke="#DDD8CE" strokeWidth="1" strokeDasharray="3 3" />
          <text x="16" y="34" fill="#204C3B" fontSize="8" fontWeight="600" letterSpacing="0.06em">
            RETURN VISIT
          </text>
          <text x="16" y="50" fill="#181A18" fontSize="10" fontWeight="500">
            2 cold coffees
          </text>
          <text x="16" y="64" fill="#4F544E" fontSize="8.5">
            + 1 mini brownie
          </text>
          <text x="119" y="47" textAnchor="middle" fill="#204C3B" fontSize="9.5" fontWeight="600">
            ₹20
          </text>
          <text x="119" y="60" textAnchor="middle" fill="#4F544E" fontSize="7">
            capped
          </text>
        </g>

        {/* Labels below baseline */}
        <text x="120" y="172" textAnchor="middle" fill="#4F544E" fontSize="10.5" fontWeight="500">
          1. Paid visit &amp; code
        </text>
        <text x="362" y="172" textAnchor="middle" fill="#4F544E" fontSize="10.5" fontWeight="500">
          2. Pass saved on phone
        </text>
        <text x="606" y="172" textAnchor="middle" fill="#4F544E" fontSize="10.5" fontWeight="500">
          3. Verified Wed return
        </text>
      </svg>
    </figure>
  );
}

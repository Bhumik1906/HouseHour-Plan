/**
 * Original scalable fine-line illustration of an independent Vadodara café storefront.
 * Warm paper #FAF9F3, deep ink #16372B, soft sage #E5ECDD, restrained clay #A24E29.
 */
export function StorefrontIllustration() {
  return (
    <figure className="w-full max-w-[490px] mx-auto" aria-label="Illustrated independent café storefront">
      <svg
        viewBox="0 0 480 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        role="img"
        aria-labelledby="storefront-title"
      >
        <title id="storefront-title">
          Fine-line drawing of an independent café storefront with striped awning, coffee counter, and a Wednesday return offer board.
        </title>

        {/* Ground hairline */}
        <line x1="20" y1="364" x2="460" y2="364" stroke="#16372B" strokeWidth="1.5" />
        <line x1="56" y1="376" x2="180" y2="376" stroke="#C6D0C6" strokeWidth="1" />
        <line x1="280" y1="376" x2="424" y2="376" stroke="#C6D0C6" strokeWidth="1" />

        {/* Subtle warm sun circle */}
        <circle cx="384" cy="76" r="34" fill="#E5ECDD" />
        <circle cx="384" cy="76" r="34" stroke="#C6D0C6" strokeWidth="1" />

        {/* Building facade */}
        <rect x="64" y="68" width="352" height="296" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.6" />
        {/* Roof cornice */}
        <rect x="52" y="54" width="376" height="16" fill="#E5ECDD" stroke="#16372B" strokeWidth="1.6" />
        <line x1="64" y1="84" x2="416" y2="84" stroke="#C6D0C6" strokeWidth="1" />

        {/* Hanging wall clock / brand cue */}
        <circle cx="240" cy="108" r="14" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.5" />
        <path d="M240 100 v8 l5 3.5" stroke="#A24E29" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

        {/* Facade signage bar */}
        <rect x="132" y="130" width="216" height="24" fill="#16372B" />
        <text
          x="240"
          y="146"
          textAnchor="middle"
          fill="#FAF9F3"
          fontSize="10"
          fontWeight="600"
          letterSpacing="0.18em"
          fontFamily="sans-serif"
        >
          NEIGHBOURHOOD CAFÉ
        </text>

        {/* Striped Awning */}
        <g>
          <path d="M52 164 H428 L442 204 H38 Z" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.6" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const xTop = 52 + i * 47;
            const xBot = 38 + i * 50.5;
            return i % 2 === 0 ? (
              <polygon
                key={i}
                points={`${xTop},164 ${xTop + 47},164 ${xBot + 50.5},204 ${xBot},204`}
                fill="#E5ECDD"
                stroke="#16372B"
                strokeWidth="0.9"
              />
            ) : null;
          })}
          {/* Scalloped lower edge */}
          <path
            d="M38 204 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0 q12.5 14 25 0"
            fill="#FAF9F3"
            stroke="#16372B"
            strokeWidth="1.4"
          />
        </g>

        {/* Arched Entrance Door */}
        <path
          d="M98 364 V258 A42 42 0 0 1 182 258 V364 Z"
          fill="#E5ECDD"
          stroke="#16372B"
          strokeWidth="1.6"
        />
        <path
          d="M108 364 V260 A32 32 0 0 1 172 260 V364 Z"
          fill="#FAF9F3"
          stroke="#16372B"
          strokeWidth="1.2"
        />
        {/* Door window panes */}
        <line x1="140" y1="228" x2="140" y2="310" stroke="#C6D0C6" strokeWidth="1" />
        <line x1="108" y1="268" x2="172" y2="268" stroke="#C6D0C6" strokeWidth="1" />
        {/* Door handle */}
        <line x1="162" y1="316" x2="162" y2="332" stroke="#A24E29" strokeWidth="2.2" strokeLinecap="round" />

        {/* Serving Window with counter & two cold coffees */}
        <rect x="212" y="232" width="174" height="94" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.6" />
        <rect x="220" y="240" width="158" height="78" fill="#E5ECDD" fillOpacity="0.45" stroke="#C6D0C6" strokeWidth="1" />
        {/* Window ledge counter */}
        <rect x="200" y="324" width="198" height="10" fill="#16372B" />

        {/* Hanging pendant lights inside */}
        <line x1="260" y1="240" x2="260" y2="260" stroke="#16372B" strokeWidth="1.1" />
        <path d="M250 264 h20 a10 6 0 0 0 -20 0 Z" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.2" />
        <line x1="336" y1="240" x2="336" y2="260" stroke="#16372B" strokeWidth="1.1" />
        <path d="M326 264 h20 a10 6 0 0 0 -20 0 Z" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.2" />

        {/* Two iced coffees on counter */}
        <g transform="translate(242, 286)">
          <rect x="0" y="8" width="18" height="30" rx="2" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.4" />
          <line x1="3" y1="16" x2="15" y2="16" stroke="#A24E29" strokeWidth="1.1" />
          <line x1="12" y1="0" x2="10" y2="10" stroke="#16372B" strokeWidth="1.3" />
        </g>
        <g transform="translate(268, 286)">
          <rect x="0" y="8" width="18" height="30" rx="2" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.4" />
          <line x1="3" y1="16" x2="15" y2="16" stroke="#A24E29" strokeWidth="1.1" />
          <line x1="12" y1="0" x2="10" y2="10" stroke="#16372B" strokeWidth="1.3" />
        </g>

        {/* Mini brownie plate beside coffees */}
        <ellipse cx="322" cy="321" rx="18" ry="3.5" fill="#FAF9F3" stroke="#16372B" strokeWidth="1.2" />
        <rect x="311" y="309" width="22" height="11" rx="1" fill="#A24E29" fillOpacity="0.85" stroke="#16372B" strokeWidth="1.2" />

        {/* Sidewalk A-frame chalkboard sign */}
        <g transform="translate(38, 294)">
          <polygon points="10,6 44,6 50,70 4,70" fill="#16372B" />
          <rect x="13" y="13" width="28" height="44" fill="#FAF9F3" fillOpacity="0.08" stroke="#E5ECDD" strokeWidth="0.9" />
          <text x="27" y="29" textAnchor="middle" fill="#E5ECDD" fontSize="6.5" fontWeight="600" letterSpacing="0.06em" fontFamily="sans-serif">
            WED
          </text>
          <text x="27" y="40" textAnchor="middle" fill="#FAF9F3" fontSize="6.8" fontWeight="700" fontFamily="sans-serif">
            2–5 PM
          </text>
          <line x1="17" y1="46" x2="37" y2="46" stroke="#A24E29" strokeWidth="1.2" />
          <text x="27" y="54" textAnchor="middle" fill="#E5ECDD" fontSize="4.8" fontFamily="sans-serif">
            RETURN PASS
          </text>
        </g>

        {/* Potted plant right of door */}
        <g transform="translate(402, 314)">
          <polygon points="6,28 28,28 24,50 10,50" fill="#A24E29" fillOpacity="0.2" stroke="#16372B" strokeWidth="1.3" />
          <path d="M17 28 C12 16 4 12 6 4 C14 6 17 16 17 28 Z" fill="#E5ECDD" stroke="#16372B" strokeWidth="1.2" />
          <path d="M17 28 C22 14 30 12 28 2 C20 6 17 16 17 28 Z" fill="#E5ECDD" stroke="#16372B" strokeWidth="1.2" />
        </g>
      </svg>
    </figure>
  );
}

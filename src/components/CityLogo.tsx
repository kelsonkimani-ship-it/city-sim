interface CityLogoProps {
  className?: string;
}

/**
 * Bespoke inline SVG title lockup for City Sim.
 * Architectural scale-model emblem paired with bold display wordmark.
 */
export function CityLogo({ className = '' }: CityLogoProps) {
  return (
    <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
      <svg
        width="76"
        height="48"
        viewBox="0 0 76 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Ground plinth */}
        <path d="M8 42H68" stroke="#182733" strokeWidth="3" strokeLinecap="round" />
        {/* Left cottage */}
        <rect x="14" y="27" width="14" height="14" rx="1.5" fill="#EFE8DA" stroke="#182733" strokeWidth="2.2" />
        <path d="M11 28L21 19L31 28H11Z" fill="#D4653E" stroke="#182733" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Center tower */}
        <rect x="30" y="9" width="16" height="32" rx="1.5" fill="#4A89B8" stroke="#182733" strokeWidth="2.2" />
        <line x1="34" y1="15" x2="42" y2="15" stroke="#EAF4FA" strokeWidth="2" strokeLinecap="round" />
        <line x1="34" y1="21" x2="42" y2="21" stroke="#EAF4FA" strokeWidth="2" strokeLinecap="round" />
        <line x1="34" y1="27" x2="42" y2="27" stroke="#EAF4FA" strokeWidth="2" strokeLinecap="round" />
        <line x1="38" y1="4" x2="38" y2="9" stroke="#182733" strokeWidth="2.2" strokeLinecap="round" />
        {/* Right mid-rise & park tree */}
        <rect x="49" y="20" width="13" height="21" rx="1.5" fill="#E3CEAE" stroke="#182733" strokeWidth="2.2" />
        <line x1="52.5" y1="26" x2="58.5" y2="26" stroke="#182733" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="52.5" y1="31" x2="58.5" y2="31" stroke="#182733" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="65" cy="31" r="4.5" fill="#4B9252" stroke="#182733" strokeWidth="1.8" />
        <line x1="65" y1="35.5" x2="65" y2="41" stroke="#182733" strokeWidth="2" strokeLinecap="round" />
      </svg>

      <h1
        className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-none text-[#16232e]"
        style={{
          fontFamily: 'var(--font-display)',
          textShadow: '0 2px 0 rgba(255,255,255,0.65)',
        }}
      >
        City Sim
      </h1>
    </div>
  );
}

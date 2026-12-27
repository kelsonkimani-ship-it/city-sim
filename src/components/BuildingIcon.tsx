import { type ToolType } from '../game/types';

interface BuildingIconProps {
  tool: ToolType;
  className?: string;
}

export function BuildingIcon({ tool, className = 'w-5 h-5' }: BuildingIconProps) {
  switch (tool) {
    case 'inspect':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 3l14 7-6 2-2 6L5 3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'road':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 3L4 21M17 3l3 18" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M12 4v3M12 10.5v3M12 17v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'residential':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 11l8-7 8 7" stroke="#c85c39" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 10v10h12V10" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <rect x="10" y="14" width="4" height="6" fill="#2f8a5b" />
        </svg>
      );
    case 'commercial':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="4" width="14" height="17" rx="1" stroke="currentColor" strokeWidth="2" />
          <rect x="8" y="7" width="3" height="3" fill="#2c6fb8" />
          <rect x="13" y="7" width="3" height="3" fill="#2c6fb8" />
          <rect x="8" y="12" width="3" height="3" fill="#2c6fb8" />
          <rect x="13" y="12" width="3" height="3" fill="#2c6fb8" />
        </svg>
      );
    case 'industrial':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3 20V10l6 4V10l6 4V6h4v14H3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 3h2" stroke="#c88021" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'power':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M13 2L5 14h6l-1 8 9-12h-6l0-8z" fill="#e5a623" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3c-4 5.2-6 8.3-6 11a6 6 0 1012 0c0-2.7-2-5.8-6-11z"
            fill="#2b91bd"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'park':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="9" r="5" fill="#439a55" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 14v7M8 21h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'civic':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3 10l9-6 9 6H3z" fill="#b84b36" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6 10v8M10 10v8M14 10v8M18 10v8M3 20h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'bulldoze':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 17h11V9H8l-3 5v3z" stroke="#c44d38" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 14l4 3M19 9v8" stroke="#c44d38" strokeWidth="2" strokeLinecap="round" />
          <circle cx="8" cy="18" r="2" fill="currentColor" />
          <circle cx="13" cy="18" r="2" fill="currentColor" />
        </svg>
      );
  }
}

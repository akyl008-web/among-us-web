import type { TaskVariant } from './taskCatalog';

/** Simple line icons per mini-game (no emoji, no external assets). */
export function TaskIcon({ variant }: { variant: TaskVariant }) {
  const common = {
    width: 26,
    height: 26,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (variant) {
    case 'wires':
      return (
        <svg {...common}>
          <path d="M3 6h4c5 0 5 12 10 12h4M3 18h4c2 0 3-2 4-4M21 6h-4c-2 0-3 2-4 4" />
        </svg>
      );
    case 'scan':
      return (
        <svg {...common}>
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />
        </svg>
      );
    case 'download':
      return (
        <svg {...common}>
          <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
        </svg>
      );
    case 'fuel':
      return (
        <svg {...common}>
          <path d="M6 4h8l3 3v13H6zM9 4V2M10 13c0-2 2-4 2-4s2 2 2 4a2 2 0 0 1-4 0z" />
        </svg>
      );
    case 'radar':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4" />
          <path d="M12 12l6-6" />
        </svg>
      );
    case 'numbers':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case 'simon':
      return (
        <svg {...common}>
          <path d="M12 3a9 9 0 1 0 9 9" />
          <path d="M12 7a5 5 0 1 0 5 5" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
        </svg>
      );
  }
}

import { useState } from 'react';
import { FighterConfig } from '../types/game';

interface Props {
  fighter: FighterConfig;
  className?: string;
  flip?: boolean;
  dimmed?: boolean;
}

export function FighterPortrait({ fighter, className = 'w-12 h-12', flip = false, dimmed = false }: Props) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(fighter.portraitUrl && !imgError);

  return (
    <div
      className={`relative overflow-hidden shrink-0 border-2 border-slate-200/90 shadow-md ${
        dimmed ? 'grayscale opacity-50' : ''
      } ${className}`}
      style={{
        background: `radial-gradient(circle at 35% 30%, ${fighter.accentColor} 0%, ${fighter.primaryColor} 58%, ${fighter.secondaryColor} 100%)`,
      }}
    >
      {showImage ? (
        <img
          src={fighter.portraitUrl}
          alt={fighter.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover ${flip ? '-scale-x-100' : ''}`}
        />
      ) : (
        <svg
          viewBox="0 0 100 100"
          className={`w-full h-full ${flip ? '-scale-x-100' : ''}`}
          aria-label={fighter.name}
        >
          {/* Starburst backdrop */}
          <g opacity="0.32" fill="#ffffff">
            <polygon points="50,50 0,8 22,0" />
            <polygon points="50,50 78,0 100,12" />
            <polygon points="50,50 100,62 94,88" />
            <polygon points="50,50 0,72 6,42" />
          </g>
          {/* Shoulders & armor bust */}
          <path
            d="M12,102 L22,68 L50,58 L78,68 L88,102 Z"
            fill={fighter.secondaryColor}
            stroke="#091124"
            strokeWidth="4.5"
          />
          <path
            d="M28,100 L35,66 L50,62 L65,66 L72,100 Z"
            fill={fighter.primaryColor}
            stroke="#091124"
            strokeWidth="3.5"
          />
          {/* Chest crest */}
          <polygon
            points="50,72 60,82 50,94 40,82"
            fill={fighter.accentColor}
            stroke="#091124"
            strokeWidth="3"
          />
          {/* Head / Helmet */}
          <circle
            cx="50"
            cy="42"
            r="21"
            fill={fighter.skinColor ?? '#e2b890'}
            stroke="#091124"
            strokeWidth="4.5"
          />
          <path
            d="M26,42 C26,18 74,18 74,42 L68,36 L32,36 Z"
            fill={fighter.primaryColor}
            stroke="#091124"
            strokeWidth="4"
          />
          {/* Visor / fierce brow */}
          <polygon
            points="35,39 67,37 64,47 38,46"
            fill={fighter.accentColor}
            stroke="#091124"
            strokeWidth="3"
          />
          {/* Crown spike accent */}
          <polygon
            points="44,21 50,7 56,21"
            fill={fighter.accentColor}
            stroke="#091124"
            strokeWidth="3"
          />
        </svg>
      )}
    </div>
  );
}

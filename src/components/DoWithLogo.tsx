import React from 'react';

interface DoWithLogoProps {
  className?: string;
  size?: number;
}

export const DoWithLogo: React.FC<DoWithLogoProps> = ({ className = 'w-9 h-9', size = 36 }) => {
  return (
    <div
      className={`relative rounded-xl overflow-hidden shadow-md flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-black border border-slate-700/60 shrink-0 group ${className}`}
      style={{ width: size, height: size }}
      title="DoWith Official Brand Logo"
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full p-1.5 transition-transform duration-300 group-hover:scale-105"
      >
        <defs>
          {/* Subtle logo gradients */}
          <linearGradient id="dwLogoGrad" x1="10%" y1="10%" x2="90%" y2="90%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>

          <linearGradient id="dwAccentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>

          {/* Glow filter */}
          <filter id="dwGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.5" />
          </filter>
        </defs>

        {/* Ambient background ring accent */}
        <circle cx="50" cy="50" r="42" stroke="white" strokeOpacity="0.06" strokeWidth="2" />

        {/* Main "DoWith" Monogram Emblem:
            Interconnected 'D' and 'W' combining forward action (Do) and collaboration (With)
        */}
        <g filter="url(#dwGlow)">
          {/* Bold 'D' Outer Arc */}
          <path
            d="M 24 24 L 46 24 C 64 24 76 34 76 50 C 76 66 64 76 46 76 L 24 76 Z"
            stroke="url(#dwLogoGrad)"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interlocking 'W' Ribbon traversing the D */}
          <path
            d="M 36 40 L 46 64 L 56 46 L 66 64 L 74 44"
            stroke="url(#dwAccentGrad)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Core Accent Sparkle Dot */}
          <circle cx="56" cy="33" r="3.5" fill="#38BDF8" />
        </g>
      </svg>
    </div>
  );
};

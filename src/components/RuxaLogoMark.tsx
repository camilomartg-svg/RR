import React from 'react';

interface RuxaLogoMarkProps {
  className?: string;
  inverted?: boolean;
}

/**
 * Clean flat vector mark faithful to the official Ruleta Ruxa camera-revolver logo.
 * Uses strictly the logo's two tones: Ruxa red (#ED1B3E) and pure white (#FFFFFF).
 */
export const RuxaLogoMark: React.FC<RuxaLogoMarkProps> = ({
  className = 'w-8 h-7',
  inverted = false,
}) => {
  const fg = inverted ? '#FFFFFF' : '#ED1B3E';
  const bg = inverted ? '#ED1B3E' : '#FFFFFF';

  return (
    <svg
      viewBox="0 0 120 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="24" y="13" width="15" height="6" rx="3" fill={fg} />
      <path
        d="M44 10H76C79 10 81.5 12 82.8 14.8L86 22H100C106.6 22 112 27.4 112 34V74C112 80.6 106.6 86 100 86H20C13.4 86 8 80.6 8 74V34C8 27.4 13.4 22 20 22H34L37.2 14.8C38.5 12 41 10 44 10Z"
        fill={fg}
      />
      <circle cx="60" cy="56" r="31.5" fill={bg} />
      <circle cx="60" cy="56" r="28" fill={fg} />
      <circle cx="60" cy="37.5" r="6" fill={bg} />
      <circle cx="76" cy="46.75" r="6" fill={bg} />
      <circle cx="76" cy="65.25" r="6" fill={bg} />
      <circle cx="60" cy="74.5" r="6" fill={bg} />
      <circle cx="44" cy="65.25" r="6" fill={bg} />
      <circle cx="44" cy="46.75" r="6" fill={bg} />
      <circle cx="60" cy="56" r="4" fill={bg} />
    </svg>
  );
};

interface RuxaFullLogoProps {
  className?: string;
}

/**
 * Full crisp vector emblem matching the official red Ruleta Ruxa logo:
 * pure #ED1B3E background, white camera-revolver cylinder, "ruleta ruxa", and "TRIVIA & FOTOS".
 */
export const RuxaFullLogo: React.FC<RuxaFullLogoProps> = ({
  className = 'w-32 h-36',
}) => {
  return (
    <svg
      viewBox="0 0 240 270"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="ruleta ruxa — Trivia & Fotos"
    >
      <rect width="240" height="270" rx="20" fill="#ED1B3E" />
      <g transform="translate(36, 20) scale(1.4)">
        <rect x="24" y="13" width="15" height="6" rx="3" fill="#FFFFFF" />
        <path
          d="M44 10H76C79 10 81.5 12 82.8 14.8L86 22H100C106.6 22 112 27.4 112 34V74C112 80.6 106.6 86 100 86H20C13.4 86 8 80.6 8 74V34C8 27.4 13.4 22 20 22H34L37.2 14.8C38.5 12 41 10 44 10Z"
          fill="#FFFFFF"
        />
        <circle cx="60" cy="56" r="31.5" fill="#ED1B3E" />
        <circle cx="60" cy="56" r="28" fill="#FFFFFF" />
        <circle cx="60" cy="37.5" r="6" fill="#ED1B3E" />
        <circle cx="76" cy="46.75" r="6" fill="#ED1B3E" />
        <circle cx="76" cy="65.25" r="6" fill="#ED1B3E" />
        <circle cx="60" cy="74.5" r="6" fill="#ED1B3E" />
        <circle cx="44" cy="65.25" r="6" fill="#ED1B3E" />
        <circle cx="44" cy="46.75" r="6" fill="#ED1B3E" />
        <circle cx="60" cy="56" r="4" fill="#ED1B3E" />
      </g>
      <text
        x="120"
        y="196"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
        fontSize="36"
        fontWeight="800"
        letterSpacing="-0.5"
      >
        ruleta ruxa
      </text>
      <text
        x="120"
        y="224"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
        fontSize="13.5"
        fontWeight="600"
        letterSpacing="3.2"
      >
        TRIVIA &amp; FOTOS
      </text>
    </svg>
  );
};

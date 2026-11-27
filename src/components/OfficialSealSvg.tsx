import React from 'react';

interface OfficialSealSvgProps {
  className?: string;
  variant?: 'color' | 'monochrome';
}

export const OfficialSealSvg: React.FC<OfficialSealSvgProps> = ({
  className = 'w-14 h-14',
  variant = 'monochrome',
}) => {
  const strokeColor = variant === 'color' ? '#0f766e' : '#1e293b';
  const accentColor = variant === 'color' ? '#b45309' : '#1e293b';

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="ตราสัญลักษณ์ราชการส่วนท้องถิ่นด้านสาธารณสุข"
    >
      <circle cx="50" cy="50" r="46" stroke={strokeColor} strokeWidth="2.5" />
      <circle cx="50" cy="50" r="40" stroke={strokeColor} strokeWidth="1" strokeDasharray="2 2" />
      {/* Stylized Thai Kranok / Civic Shield Crest */}
      <path
        d="M50 16C57 24 64 27 72 28C72 48 66 66 50 78C34 66 28 48 28 28C36 27 43 24 50 16Z"
        stroke={strokeColor}
        strokeWidth="2.2"
        fill="none"
      />
      {/* Public Health Caduceus / Leaf Cross Emblem */}
      <path d="M50 32V62" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M38 44H62" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M50 32C44 37 42 44 50 50C58 44 56 37 50 32Z"
        stroke={strokeColor}
        strokeWidth="1.5"
        fill="none"
      />
      <circle cx="50" cy="44" r="3" fill={accentColor} />
      <path
        d="M36 69C41 73 45 76 50 79C55 76 59 73 64 69"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};

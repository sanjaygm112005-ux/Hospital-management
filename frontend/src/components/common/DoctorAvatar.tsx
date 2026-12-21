import React, { useState } from 'react';

const PALETTES = [
  { bg: 'from-teal-500 to-sky-700', accent: '#ccfbf1' },
  { bg: 'from-sky-600 to-blue-900', accent: '#e0f2fe' },
  { bg: 'from-cyan-600 to-teal-800', accent: '#cffafe' },
  { bg: 'from-blue-600 to-indigo-900', accent: '#dbeafe' },
  { bg: 'from-emerald-600 to-teal-800', accent: '#d1fae5' },
];

export const DoctorAvatar: React.FC<{
  name: string;
  id?: number;
  photoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}> = ({ name, id = 1, photoUrl, size = 'md' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = PALETTES[Math.abs(id) % PALETTES.length];
  const cleanName = name.replace(/^Dr\.\s*/i, '').replace(/\s*\(Demo.*?\)$/i, '');
  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const sizeClass =
    size === 'lg'
      ? 'w-24 h-24 text-2xl rounded-2xl'
      : size === 'sm'
      ? 'w-10 h-10 text-sm rounded-xl'
      : 'w-14 h-14 text-lg rounded-2xl';

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} object-cover border border-slate-200 shadow-md shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} bg-gradient-to-br ${palette.bg} text-white font-bold flex items-center justify-center shadow-md shrink-0 relative overflow-hidden`}
      aria-label={name}
    >
      <svg
        viewBox="0 0 80 80"
        className="absolute inset-0 w-full h-full opacity-20"
        aria-hidden="true"
      >
        <circle cx="65" cy="18" r="24" fill={palette.accent} />
        <path d="M12 72 C18 52, 62 52, 68 72 Z" fill={palette.accent} />
      </svg>
      <span className="relative z-10 tracking-tight">{initials || 'DR'}</span>
    </div>
  );
};

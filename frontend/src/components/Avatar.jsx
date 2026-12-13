import { useState } from 'react';

const COLORS = [
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-600',
  'from-violet-500 to-purple-600',
  'from-cyan-500 to-sky-600',
];

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

// Shows the photo if there is one, otherwise coloured initials
export default function Avatar({ name, image, className = 'h-12 w-12', rounded = 'rounded-full', textClass = 'text-base' }) {
  const [broken, setBroken] = useState(false);
  const color = COLORS[(name || '').length % COLORS.length];

  if (image && !broken) {
    return (
      <img
        src={image}
        alt={name}
        onError={() => setBroken(true)}
        className={`${className} ${rounded} shrink-0 bg-slate-100 object-cover`}
      />
    );
  }
  return (
    <div
      className={`${className} ${rounded} ${textClass} flex shrink-0 items-center justify-center bg-linear-to-br ${color} font-bold text-white`}
    >
      {initials(name)}
    </div>
  );
}

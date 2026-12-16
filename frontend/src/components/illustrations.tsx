/** Flat inline illustrations. Decorative only, so they are hidden from screen readers. */

/** "Lembar", the companion: a sheet of paper with a friendly face. */
export function Mascot({ className = "size-20", mood = "smile" }: { className?: string; mood?: "smile" | "think" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" className={className}>
      <ellipse cx="40" cy="73" rx="22" ry="4" fill="#dbe8ff" />
      <path d="M18 12a6 6 0 0 1 6-6h24l16 16v42a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6Z" fill="#fff" stroke="#2864c7" strokeWidth="3" />
      <path d="M48 6v11a5 5 0 0 0 5 5h11" fill="#cfe0ff" stroke="#2864c7" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="32" cy="38" r="3" fill="#172b4d" />
      <circle cx="49" cy="38" r="3" fill="#172b4d" />
      <circle cx="26" cy="46" r="3.5" fill="#ffc9b8" />
      <circle cx="55" cy="46" r="3.5" fill="#ffc9b8" />
      <path
        d={mood === "smile" ? "M33 47q7.5 8 15 0" : "M35 50h11"}
        fill="none"
        stroke="#172b4d"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M28 59h24" stroke="#4f8ef7" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Person({ x, y, scale = 1, shirt, hair }: { x: number; y: number; scale?: number; shirt: string; hair: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-22 62V44a22 22 0 0 1 44 0v18Z" fill={shirt} />
      <circle cy="6" r="17" fill="#f2c29b" />
      <path d="M-17 6a17 17 0 0 1 34 0q-9-2-14-9-7 8-20 9Z" fill={hair} />
      <circle cx="-6" cy="8" r="1.8" fill="#172b4d" />
      <circle cx="6" cy="8" r="1.8" fill="#172b4d" />
      <path d="M-5 14q5 4 10 0" fill="none" stroke="#172b4d" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

export function FamilyScene({ className = "w-full" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 26 320 144" className={className}>
      <path d="M12 170C6 92 74 34 160 34s154 58 148 136Z" fill="#eaf2ff" />
      <circle cx="262" cy="48" r="16" fill="#ffd98a" />
      {/* house */}
      <path d="M34 94 72 64l38 30v60H34Z" fill="#fff" stroke="#bcd3fb" strokeWidth="3" strokeLinejoin="round" />
      <path d="M26 98 72 62l46 36" fill="none" stroke="#2864c7" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="62" y="122" width="20" height="32" rx="4" fill="#4f8ef7" />
      <Person x={146} y={94} shirt="#2864c7" hair="#2b2b3a" />
      <Person x={196} y={98} scale={0.95} shirt="#4f8ef7" hair="#3d2a24" />
      <Person x={171} y={122} scale={0.68} shirt="#f0a93a" hair="#2b2b3a" />
      <g transform="translate(236 92) rotate(8)">
        <rect width="46" height="60" rx="7" fill="#fff" stroke="#2864c7" strokeWidth="3" />
        <path d="M10 16h26M10 27h26M10 38h16" stroke="#bcd3fb" strokeWidth="4" strokeLinecap="round" />
        <circle cx="36" cy="48" r="11" fill="#25855a" />
        <path d="m31 48 4 4 7-8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M4 163h312" stroke="#bcd3fb" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

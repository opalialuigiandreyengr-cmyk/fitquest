/** A road lantern, lit or dark. */
export function Lantern({ lit, className = "" }: { lit: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 48 64" aria-hidden className={`overflow-visible ${className}`}>
      {lit && <g fill="#ffb834"><circle cx="24" cy="36" r="30" opacity=".14" /><circle cx="24" cy="36" r="22" opacity=".2" /></g>}
      <g stroke="#070a1e" strokeWidth="3" strokeLinejoin="round">
        <path d="M18 12V7a6 6 0 0 1 12 0v5" fill="none" stroke="#070a1e" strokeWidth="6" /><path d="M18 12V7a6 6 0 0 1 12 0v5" fill="none" stroke={lit ? "#ffcb5c" : "#4a5f97"} strokeWidth="2.5" />
        <path d="M14 22h20l3 30H11Z" fill={lit ? "#ffd873" : "#14224d"} />
        {lit && <path d="M14 22h9l-4 30h-8Z" fill="#fff6d6" stroke="none" />}
        {lit && <path d="M24 29c5 5 6 9 6 12a6 6 0 0 1-12 0c0-3 1-7 6-12Z" fill="#ff8a2b" strokeWidth="2" />}
        <path d="M24 10 40 22H8Z" fill={lit ? "#e08a1e" : "#2c3f76"} /><path d="M24 10 40 22H25Z" fill={lit ? "#a9560f" : "#1f2e5c"} stroke="none" /><path d="M24 10 40 22H8Z" fill="none" />
        <path d="M9 51h30v7H9Z" fill={lit ? "#e08a1e" : "#2c3f76"} />
      </g>
    </svg>
  );
}

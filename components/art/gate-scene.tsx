/** Sign-in illustration: a lone hunter in front of a glowing gate. */
export function GateScene({ className = "" }: { className?: string }) {
  const sparks = [[92, 70, 2], [120, 40, 1.5], [280, 58, 2.2], [304, 112, 1.4], [76, 128, 1.6], [318, 168, 1.8], [256, 26, 1.3], [66, 190, 1.3], [146, 20, 1.2], [330, 80, 1.2]];
  return (
    <svg viewBox="0 0 390 300" aria-hidden className={className}>
      <defs>
        <radialGradient id="gate-halo"><stop stopColor="#2f9fe6" stopOpacity=".6" /><stop offset=".55" stopColor="#1763a6" stopOpacity=".22" /><stop offset="1" stopColor="#1763a6" stopOpacity="0" /></radialGradient>
        <radialGradient id="gate-core"><stop stopColor="#f2fbff" /><stop offset=".28" stopColor="#8edcff" /><stop offset=".65" stopColor="#2382cb" /><stop offset="1" stopColor="#0a2a52" /></radialGradient>
        <linearGradient id="gate-floor" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4cc3ff" stopOpacity=".55" /><stop offset="1" stopColor="#4cc3ff" stopOpacity="0" /></linearGradient>
        <linearGradient id="gate-rock" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#163456" /><stop offset="1" stopColor="#060d1a" /></linearGradient>
        <linearGradient id="gate-fade" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#04070f" stopOpacity="0" /><stop offset="1" stopColor="#04070f" /></linearGradient>
        <clipPath id="gate-clip"><ellipse cx="195" cy="132" rx="70" ry="108" /></clipPath>
      </defs>

      <ellipse cx="195" cy="136" rx="195" ry="160" fill="url(#gate-halo)" />
      <path d="M0 236 34 150 62 178 96 96 128 236ZM390 236 352 138 330 176 296 88 262 236Z" fill="#0b1c33" />
      <path d="M34 150 62 178 50 236H20ZM352 138 330 176 340 236H372Z" fill="#122b49" />

      <ellipse cx="195" cy="132" rx="70" ry="108" fill="url(#gate-core)" />
      <g clipPath="url(#gate-clip)" fill="none" strokeLinecap="round">
        <g className="gate-swirl">
          <path d="M195 132c18-26 54-10 50 26-4 42-62 62-98 32-44-38-22-118 48-128" stroke="#e3f6ff" strokeOpacity=".75" strokeWidth="3" />
          <path d="M195 132c-18 26-54 10-50-26 4-42 62-62 98-32 44 38 22 118-48 128" stroke="#bfeaff" strokeOpacity=".6" strokeWidth="3" />
          <path d="M195 132c6-14 26-8 24 10-2 22-34 28-50 8-20-28 2-66 40-64" stroke="#fff" strokeOpacity=".7" strokeWidth="2" />
          <path d="M195 132c-30 50-90 20-90-40M195 132c30-50 90-20 90 40" stroke="#4cc3ff" strokeOpacity=".7" strokeWidth="6" />
        </g>
      </g>
      <ellipse cx="195" cy="132" rx="70" ry="108" fill="none" stroke="#c9f0ff" strokeWidth="3" />
      <ellipse cx="195" cy="132" rx="79" ry="118" fill="none" stroke="#4cc3ff" strokeOpacity=".55" strokeWidth="5" strokeDasharray="2 9" />
      <ellipse cx="195" cy="132" rx="87" ry="126" fill="none" stroke="#4cc3ff" strokeOpacity=".3" />
      <path d="M195-2 201 10 195 22 189 10ZM102 126 110 132 102 138 94 132ZM288 126 296 132 288 138 280 132Z" fill="#dff5ff" />

      <path d="M0 232H390V300H0Z" fill="#071122" />
      <path d="M140 236H250L300 300H90Z" fill="url(#gate-floor)" />
      <path d="M0 300V216L40 226 74 208 108 240 84 262 120 300ZM390 300V212L348 224 318 206 282 238 308 262 272 300Z" fill="url(#gate-rock)" />
      <path d="M40 226 74 208 84 262 52 300ZM348 224 318 206 308 262 340 300Z" fill="#1c3f66" fillOpacity=".55" />
      <path d="M74 208 108 240 84 262M318 206 282 238 308 262" fill="none" stroke="#6fcaff" strokeOpacity=".75" strokeWidth="1.5" />

      {/* The hunter */}
      <path d="M195 176 205 182 208 194 221 203 226 236 218 268 206 262 203 274H197L195 262 193 274H187L184 262 172 268 164 236 169 203 182 194 185 182Z" fill="#030811" />
      <path d="M185 182 195 176 205 182M182 194 169 203 164 236 172 268M208 194 221 203 226 236 218 268" fill="none" stroke="#9fe0ff" strokeWidth="1.4" />
      <path d="m222 214 20 50 1 9-7-6-20-50Z" fill="#030811" stroke="#9fe0ff" strokeWidth="1" />
      <path d="M197 274 210 300H180L193 274Z" fill="#030811" fillOpacity=".7" />

      <g fill="#c9f0ff">{sparks.map(([x, y, r]) => <path key={`${x}`} d={`M${x} ${y - r * 2}l${r} ${r * 2}-${r} ${r * 2}-${r}-${r * 2}Z`} />)}</g>
      <path d="M0 250H390V300H0Z" fill="url(#gate-fade)" />
    </svg>
  );
}

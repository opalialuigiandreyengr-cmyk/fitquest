const INK = "#070a1e";

/** A hunter's signal bell. It glows and rings while reminders are on. */
export function SignalBell({ on, className = "" }: { on: boolean; className?: string }) {
  const light = on ? "#ffe08a" : "#9fb4dc", main = on ? "#ffb834" : "#5f78ad", dark = on ? "#d07a22" : "#3d5488", gem = on ? "#4cc3ff" : "#33487a";
  return (
    <svg viewBox="0 0 220 180" aria-hidden className={className} strokeLinejoin="round" strokeLinecap="round">
      <path d="M110 6 196 56V124L110 174 24 124V56Z" fill={INK} /><path d="M110 12 191 59V121L110 168 29 121V59Z" fill="#12295c" /><path d="M110 12 191 59 29 121V59Z" fill="#17367a" />
      <path d="M110 26 178 66V114L110 154 42 114V66Z" fill="none" stroke="#2a4c8f" strokeWidth="3" />
      {on && <g fill="none" stroke="#8fe3ff" strokeWidth="5"><path className="ring-wave" d="M46 64C38 78 38 96 46 110M174 64C182 78 182 96 174 110" /><path className="ring-wave ring-wave-2" d="M31 54C19 76 19 98 31 120M189 54C201 76 201 98 189 120" /></g>}
      <g className={on ? "bell-swing" : ""}>
        <path d="M101 40V31H119V40" fill="none" stroke={INK} strokeWidth="13" /><path d="M101 40V31H119V40" fill="none" stroke={main} strokeWidth="6" />
        <g className={on ? "bell-clap" : ""}><path d="M110 116V136" stroke={INK} strokeWidth="9" /><circle cx="110" cy="141" r="10" fill={dark} stroke={INK} strokeWidth="5" /><circle cx="107" cy="138" r="3" fill={light} /></g>
        <path d="M110 38C86 38 77 57 76 79 75 99 71 109 60 120V128H160V120C149 109 145 99 144 79 143 57 134 38 110 38Z" fill={main} stroke={INK} strokeWidth="6" />
        <path d="M120 40C136 45 142 60 143 79 144 99 149 109 159 120V127H124C132 104 133 64 120 40Z" fill={dark} />
        <path d="M99 45C88 51 84 65 83 82 82 98 79 108 73 117 88 104 92 66 99 45Z" fill={light} />
        <path d="M74 99C98 105 122 105 146 99L150 108C124 114 96 114 70 108Z" fill={INK} /><path d="M75 102C98 107 122 107 145 102" fill="none" stroke={light} strokeWidth="2.5" />
        <path d="M60 120H160V128H60Z" fill={dark} stroke={INK} strokeWidth="5" /><path d="M64 122H140" stroke={light} strokeWidth="3" />
        <path d="M110 58 123 74 110 92 97 74Z" fill={gem} stroke={INK} strokeWidth="5" /><path d="M110 62V74H101Z" fill={on ? "#d6f6ff" : "#5b76b0"} />
      </g>
    </svg>
  );
}

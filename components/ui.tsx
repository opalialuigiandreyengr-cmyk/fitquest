import { useId } from "react";
import { Icon, type IconName } from "./icons";

export function Panel({ lit, className = "", children }: { lit?: boolean; className?: string; children: React.ReactNode }) {
  return <section className={`panel open-window p-5 sm:p-6 ${lit ? "panel-lit" : ""} ${className}`}>{children}</section>;
}

/** Heading row with an icon plate and a HUD rule underneath. */
export function PanelTitle({ icon, children, aside }: { icon: IconName; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="hud-title">
      <span className="icon-plate"><Icon name={icon} className="size-5" /></span>
      <h2 className="flex-1 font-display text-xl font-semibold">{children}</h2>
      {aside}
    </div>
  );
}

/** Full-screen boot sequence. */
export function Loading({ label = "Summoning your hero" }: { label?: string }) {
  return (
    <div className="boot">
      <svg viewBox="0 0 320 320" aria-hidden className="w-[min(20rem,80vw)]" fill="none">
        <defs>
          <radialGradient id="boot-glow"><stop stopColor="#2f9fe6" stopOpacity=".6" /><stop offset="1" stopColor="#2f9fe6" stopOpacity="0" /></radialGradient>
          <linearGradient id="boot-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dff5ff" /><stop offset=".5" stopColor="#4cc3ff" /><stop offset="1" stopColor="#0c3858" /></linearGradient>
          <linearGradient id="boot-face" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#12365c" /><stop offset="1" stopColor="#050b16" /></linearGradient>
        </defs>
        <circle cx="160" cy="160" r="158" fill="url(#boot-glow)" className="boot-pulse" />
        <circle cx="160" cy="160" r="138" stroke="#4cc3ff" strokeOpacity=".5" strokeWidth="7" strokeDasharray="1.5 10.542" className="spin-slow" />
        <g className="boot-orbit">
          <circle cx="160" cy="160" r="122" stroke="#1d3a5f" strokeWidth="2" />
          <circle cx="160" cy="160" r="122" stroke="#4cc3ff" strokeWidth="4" pathLength="100" strokeDasharray="22 28" />
          <path d="M160 30 167 38 160 46 153 38ZM160 274 167 282 160 290 153 282Z" fill="#effaff" />
        </g>
        <g className="boot-orbit boot-reverse">
          <path d="M160 58 248 109V211L160 262 72 211V109Z" stroke="#4cc3ff" strokeOpacity=".45" strokeDasharray="34 12" strokeWidth="2" />
        </g>
        <path d="M160 86 220 114V176L160 240 100 176V114Z" fill="url(#boot-metal)" />
        <path d="M160 97 210 121V172L160 226 110 172V121Z" fill="url(#boot-face)" />
        <path d="M160 97V134L110 121Z M110 172 160 226V206Z" fill="#dff5ff" fillOpacity=".12" /><path d="M160 97 210 121 160 134Z" fill="#dff5ff" fillOpacity=".2" />
        <path d="M168 122 132 168H155L149 204 190 153H165Z" fill="url(#boot-metal)" className="boot-bolt" />
      </svg>
      <div className="w-60 text-center">
        <p className="font-display text-4xl font-bold tracking-tight">Fit<span className="text-glow">Quest</span></p>
        <div aria-hidden className="xp-bar boot-bar mt-4"><div /></div>
        <p role="status" className="mt-3 font-display text-mist">{label}…</p>
      </div>
    </div>
  );
}

export function ErrorText({ id, children }: { id?: string; children?: string }) {
  return children ? <p id={id} role="alert" className="mt-1.5 text-base text-alert">{children}</p> : null;
}

export function Field({
  label, hint, error, unit, ...input
}: { label: string; hint?: string; error?: string; unit?: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}{unit && <span className="text-mist"> ({unit})</span>}
      </label>
      <input
        id={id}
        className="field"
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...input}
      />
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-base text-mist">{hint}</p>}
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </div>
  );
}

type Option = string | { label: string; hint?: string; icon?: IconName };

/** Radio buttons, or checkboxes when `value` is a list. */
export function Choices({
  label, hint, options, value, onChange, error, columns = "grid-cols-2",
}: {
  label: string;
  hint?: string;
  options: Record<string, Option>;
  value: string | string[];
  onChange: (value: string | string[]) => void;
  error?: string;
  columns?: string;
}) {
  const id = useId();
  const many = Array.isArray(value);
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-1.5 font-medium">{label}</legend>
      {hint && <p className="mb-2 text-base text-mist">{hint}</p>}
      <div className={`grid gap-2 ${columns}`}>
        {Object.entries(options).map(([key, option]) => {
          const text = typeof option === "string" ? { label: option } : option;
          const checked = many ? value.includes(key) : value === key;
          return (
            <label key={key} className="choice">
              <input
                type={many ? "checkbox" : "radio"}
                name={id}
                checked={checked}
                onChange={() =>
                  onChange(many ? (checked ? value.filter((v) => v !== key) : [...value, key]) : key)
                }
                className="sr-only"
              />
              {text.icon && <span className="icon-plate"><Icon name={text.icon} /></span>}
              <span>
                <span className="block font-medium">{text.label}</span>
                {text.hint && <span className="block text-base leading-snug text-mist">{text.hint}</span>}
              </span>
            </label>
          );
        })}
      </div>
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </fieldset>
  );
}

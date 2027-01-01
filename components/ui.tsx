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

export function Loading({ label = "Loading your hero" }: { label?: string }) {
  return (
    <div className="grid justify-items-center gap-5 py-32">
      <svg viewBox="0 0 64 64" aria-hidden className="size-16 text-glow" fill="none" stroke="currentColor">
        <circle cx="32" cy="32" r="29" strokeWidth="3" strokeDasharray="1 5.072" className="spin-slow" />
        <circle cx="32" cy="32" r="22" strokeWidth="2" strokeDasharray="46 92.2" className="spin-fast" />
        <path d="M34 18 23 34h7l-2 12 13-18h-8Z" fill="currentColor" stroke="none" />
      </svg>
      <p role="status" className="font-display text-mist">{label}…</p>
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

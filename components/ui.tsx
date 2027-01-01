import { useId } from "react";

export function Panel({ lit, className = "", children }: { lit?: boolean; className?: string; children: React.ReactNode }) {
  return <section className={`panel open-window p-5 sm:p-6 ${lit ? "panel-lit" : ""} ${className}`}>{children}</section>;
}

export function Loading({ label = "Loading your hero" }: { label?: string }) {
  return <p role="status" className="py-24 text-center font-display text-mist">{label}…</p>;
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

type Option = string | { label: string; hint?: string };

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
              <span className="font-medium">{text.label}</span>
              {text.hint && <span className="text-base leading-snug text-mist">{text.hint}</span>}
            </label>
          );
        })}
      </div>
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </fieldset>
  );
}

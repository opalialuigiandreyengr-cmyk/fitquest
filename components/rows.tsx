import Link from "next/link";
import { Icon, type IconName } from "./icons";

/** A list of settings or actions, like the ones in a phone's own settings. */
export function Rows({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-2 font-display text-lg font-semibold">{title}</h2>}
      <div className="rows">{children}</div>
    </section>
  );
}

type Look = { icon: IconName; label: string; value?: string; danger?: boolean };

const Inside = ({ icon, label, value, danger, arrow }: Look & { arrow?: boolean }) => (
  <>
    <span className={`icon-plate ${danger ? "bg-alert/15! text-alert!" : ""}`}><Icon name={icon} className="size-5" /></span>
    <span className={`min-w-0 flex-1 font-medium ${danger ? "text-alert" : ""}`}>{label}</span>
    {value && <span className="max-w-1/2 text-right text-base leading-snug text-mist">{value}</span>}
    {arrow && <Icon name="chevron" className="size-5 text-mist" />}
  </>
);

export const RowLink = ({ href, ...look }: Look & { href: string }) => (
  <Link href={href} transitionTypes={["push"]} className="row"><Inside {...look} arrow /></Link>
);

export const RowButton = ({ onClick, disabled, ...look }: Look & { onClick: () => void; disabled?: boolean }) => (
  <button type="button" className="row" onClick={onClick} disabled={disabled}><Inside {...look} /></button>
);

import { moveOf, type MoveId } from "@/lib/workout";

/** A best set in big numbers. With a dumbbell, its weight leads. */
export function Mark({ id, amount, kg }: { id: MoveId; amount: number; kg?: number }) {
  const unit = moveOf(id).unit === "secs" ? "s" : "reps";
  return (
    <span className="text-right font-display text-2xl leading-tight font-bold whitespace-nowrap text-gold tabular-nums">
      {kg ?? amount}<span className="ml-1 text-base font-medium">{kg ? "kg" : unit}</span>
      {kg && <span className="block text-base font-medium">{amount} {unit}</span>}
    </span>
  );
}

import { formatMoney, formatPercent } from "../lib/format";
import { toneOf } from "../lib/tone";

/** A gain or loss in dollars, green or red, always with its sign. */
export function Profit({ value, percent }: { value: number | null; percent?: number | null }) {
  if (value === null) return <span className="text-dim">–</span>;
  const tone = toneOf(value);
  const sign = tone === "text-up" ? "+" : tone === "text-down" ? "−" : "";
  return (
    <span className={tone}>
      {sign}${formatMoney(Math.abs(value))}
      {percent != null && ` (${formatPercent(percent)})`}
    </span>
  );
}

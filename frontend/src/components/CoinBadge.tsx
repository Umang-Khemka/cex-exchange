import { coin } from "../lib/coins";

/** A small coloured tile that makes each asset quick to recognise. */
export function CoinBadge({ asset, size = 24 }: { asset: string; size?: number }) {
  const { sign, color } = coin(asset);
  return (
    <span
      aria-hidden="true"
      className="inline-grid shrink-0 place-items-center font-semibold text-white"
      style={{ width: size, height: size, background: color, fontSize: size * 0.54, borderRadius: size * 0.42 }}
    >
      {sign}
    </span>
  );
}

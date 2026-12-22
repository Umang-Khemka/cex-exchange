const HOUR = 60 * 60_000;
const REFRESH_AFTER = HOUR;
const USABLE_FOR = 48 * HOUR; // these are daily rates, so a missed update is fine

// Free, no key needed. Tried in order.
const SOURCES = [
  { url: "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR", name: "Frankfurter" }, // central bank rates
  { url: "https://open.er-api.com/v6/latest/USD", name: "ExchangeRate-API" },
];

let cached: { rate: number; at: number } | null = null;
let loading: Promise<void> | null = null;

/** Two decimals, so the maths matches the rate people see. Null if it can't be right. */
export function parseRate(body: any): number | null {
  const rate = Math.round(Number(body?.rates?.INR) * 100) / 100;
  return rate >= 50 && rate <= 200 ? rate : null;
}

async function load() {
  for (const { url, name } of SOURCES) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      const rate = res.ok ? parseRate(await res.json()) : null;
      if (rate !== null) {
        cached = { rate, at: Date.now() };
        return;
      }
      console.error(`❌ ${name} gave no usable USD/INR rate (${res.status})`);
    } catch (error: any) {
      console.error(`❌ ${name} exchange rate failed:`, error.message);
    }
  }
}

/** Rupees per US dollar, refreshed hourly. Null if no recent rate is available. */
export async function getInrPerUsd(): Promise<number | null> {
  if (!cached || Date.now() - cached.at > REFRESH_AFTER) {
    loading ??= load().finally(() => { loading = null; });
    await loading;
  }
  return cached && Date.now() - cached.at < USABLE_FOR ? cached.rate : null;
}

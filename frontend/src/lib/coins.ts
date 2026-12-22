const COINS: Record<string, { sign: string; color: string }> = {
  USD: { sign: "$", color: "#3f9b6c" },
  SOL: { sign: "S", color: "#8b6cf0" },
  BTC: { sign: "₿", color: "#ec9433" },
  AXIS: { sign: "A", color: "#c0476f" },
};

export const coin = (asset: string) => COINS[asset] ?? { sign: asset[0], color: "#5b606a" };

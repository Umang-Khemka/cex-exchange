import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowUpRight, Zap, Check } from "lucide-react";
import { api } from "../lib/api";
import type { BalancesMap } from "../types";

const ASSET_NAMES: Record<string, string> = {
  USD: "US Dollar",
  SOL: "Solana",
  BTC: "Bitcoin",
  ETH: "Ethereum",
  AXIS: "Axis Protocol",
};

const ASSET_PRICES: Record<string, number> = {
  USD: 1.0,
  SOL: 148.64,
  BTC: 67382.1,
  ETH: 3524.66,
  AXIS: 2.741,
};

export function WalletPage() {
  const navigate = useNavigate();
  const [balances, setBalances] = useState<BalancesMap>({});
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [depositAsset, setDepositAsset] = useState("USD");
  const [depositAmount, setDepositAmount] = useState("1000");
  const [depositSuccess, setDepositSuccess] = useState(false);

  const loadBalances = async () => {
    const data = await api.getBalances();
    setBalances(data);
  };

  useEffect(() => {
    loadBalances();
  }, []);

  // Compute total valuation in USD
  const totalValuationUSD = Object.entries(balances).reduce((sum, [asset, bal]) => {
    const totalQty = bal.available + bal.locked;
    const price = ASSET_PRICES[asset] || 1.0;
    return sum + totalQty * price;
  }, 0);

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(depositAmount);
    if (!amt || amt <= 0) return;

    await api.deposit(depositAsset, amt);
    await loadBalances();
    setDepositSuccess(true);
    setTimeout(() => {
      setDepositSuccess(false);
      setIsDepositOpen(false);
    }, 1200);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto flex flex-col gap-6 select-none">
      {/* ── Page Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-bone">
            PORTFOLIO & BALANCES
          </h1>
          <p className="text-xs text-fog mt-1 font-tabular">
            Real-time RAM balances synced with BullMQ write queue
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsDepositOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-signal hover:bg-signal-hover text-bone text-xs font-semibold rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal"
          >
            <Plus size={14} />
            <span>Deposit Funds</span>
          </button>
        </div>
      </div>

      {/* ── Total Valuation Card ── */}
      <div className="bg-surface border border-hairline p-5 flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="text-[10px] font-bold tracking-widest text-fog uppercase mb-1.5">
            ESTIMATED NET WORTH
          </div>
          <div className="font-tabular text-3xl font-bold text-bone">
            ${totalValuationUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-tabular text-bid mt-1.5">
            <ArrowUpRight size={13} />
            <span>+$284.15 (4.82%) 24h</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-2 bg-void border border-hairline rounded text-right">
            <div className="text-[10px] text-fog uppercase">Available Liquid</div>
            <div className="font-tabular text-sm font-semibold text-bone">
              ${(balances["USD"]?.available || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="px-3 py-2 bg-void border border-hairline rounded text-right">
            <div className="text-[10px] text-fog uppercase">Locked in Orders</div>
            <div className="font-tabular text-sm font-semibold text-fog">
              ${(balances["USD"]?.locked || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Asset Balances Table ── */}
      <div className="bg-surface border border-hairline overflow-hidden">
        <div className="px-4 py-3 border-b border-hairline bg-void flex items-center justify-between">
          <span className="font-display text-xs font-bold text-bone tracking-wide">
            ASSET BREAKDOWN
          </span>
          <span className="text-[10px] font-tabular text-fog">
            BACKEND MODEL: AVAILABLE / LOCKED
          </span>
        </div>

        <div
          className="grid px-4 py-2.5 text-[10px] font-medium tracking-wider text-fog border-b border-hairline bg-void/40"
          style={{ gridTemplateColumns: "180px 1fr 1fr 1fr 120px" }}
        >
          <span>ASSET</span>
          <span className="text-right">AVAILABLE</span>
          <span className="text-right">LOCKED IN ORDERS</span>
          <span className="text-right">TOTAL VALUATION</span>
          <span className="text-right">ACTION</span>
        </div>

        {Object.entries(balances).map(([asset, bal]) => {
          const total = bal.available + bal.locked;
          const valUSD = total * (ASSET_PRICES[asset] || 1.0);
          return (
            <div
              key={asset}
              className="grid items-center px-4 py-3.5 text-xs font-tabular border-b border-hairline/60 hover:bg-surface-raised transition-colors"
              style={{ gridTemplateColumns: "180px 1fr 1fr 1fr 120px" }}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-void border border-hairline flex items-center justify-center font-bold text-bone text-xs">
                  {asset.slice(0, 3)}
                </div>
                <div>
                  <div className="font-bold text-bone">{asset}</div>
                  <div className="text-[11px] text-fog">{ASSET_NAMES[asset] || asset}</div>
                </div>
              </div>

              <span className="text-right font-medium text-bone">
                {bal.available.toLocaleString(undefined, { minimumFractionDigits: 3 })}
              </span>

              <span className="text-right text-fog">
                {bal.locked.toLocaleString(undefined, { minimumFractionDigits: 3 })}
              </span>

              <span className="text-right font-semibold text-bone">
                ${valUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>

              <div className="flex justify-end gap-1.5">
                {asset !== "USD" ? (
                  <button
                    onClick={() => navigate("/trade")}
                    className="px-2.5 py-1 text-[11px] font-medium text-signal bg-signal-muted hover:bg-signal/25 rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal"
                  >
                    Trade →
                  </button>
                ) : (
                  <button
                    onClick={() => setIsDepositOpen(true)}
                    className="px-2.5 py-1 text-[11px] font-medium text-bone bg-surface-raised hover:bg-hairline rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal"
                  >
                    + Fund
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Fast Deposit Modal ── */}
      {isDepositOpen && (
        <div className="fixed inset-0 bg-void/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-surface border border-hairline w-full max-w-md p-5 flex flex-col gap-4 shadow-2xl rounded">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <Zap size={16} className="text-signal" />
                <span className="font-display text-sm font-bold text-bone">INSTANT DEPOSIT (RAM)</span>
              </div>
              <button
                onClick={() => setIsDepositOpen(false)}
                className="text-fog hover:text-bone text-xs font-mono"
              >
                ESC
              </button>
            </div>

            <form onSubmit={handleDepositSubmit} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium tracking-wider text-fog">SELECT ASSET</label>
                <div className="grid grid-cols-4 gap-1">
                  {["USD", "SOL", "BTC", "AXIS"].map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setDepositAsset(a)}
                      className={`py-1.5 text-xs font-tabular rounded border transition-colors ${
                        depositAsset === a
                          ? "bg-signal-muted border-signal text-bone font-bold"
                          : "bg-void border-hairline text-fog hover:text-bone"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium tracking-wider text-fog">AMOUNT</label>
                <div className="flex items-center justify-between bg-void border border-hairline rounded px-3 py-2 focus-within:border-signal">
                  <input
                    type="number"
                    step="any"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="bg-transparent text-sm font-tabular text-bone w-full outline-none"
                    placeholder="100.00"
                  />
                  <span className="text-xs font-tabular text-fog ml-2">{depositAsset}</span>
                </div>
              </div>

              <div className="text-[11px] font-tabular text-fog bg-void p-2 border border-hairline rounded">
                ⚡ Funds are credited immediately to in-memory balance and batched to Postgres via BullMQ.
              </div>

              <button
                type="submit"
                disabled={depositSuccess}
                className="w-full py-2.5 bg-signal hover:bg-signal-hover text-bone text-xs font-bold tracking-wider rounded transition-colors flex items-center justify-center gap-1.5 focus-visible:ring-1 focus-visible:ring-signal"
              >
                {depositSuccess ? (
                  <>
                    <Check size={14} /> DEPOSITED SUCCESSFULLY
                  </>
                ) : (
                  `CONFIRM DEPOSIT OF ${depositAmount} ${depositAsset}`
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
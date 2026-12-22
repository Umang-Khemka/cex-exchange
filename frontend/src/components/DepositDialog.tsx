import { useEffect, useState, type FormEvent } from "react";
import { errorMessage } from "../api/client";
import { loadCheckout, openCheckout, paymentsApi } from "../api/payments";
import { formatMoney } from "../lib/format";
import { useAccountStore } from "../store/accountStore";
import { useAuthStore } from "../store/authStore";
import { useUiStore } from "../store/uiStore";
import { Dialog } from "./Dialog";

type Config = Awaited<ReturnType<typeof paymentsApi.config>>;

export function DepositDialog() {
  const { closeDialog, notify, set } = useUiStore();
  const user = useAuthStore((s) => s.user);
  const [config, setConfig] = useState<Config | null>(null);
  const [amount, setAmount] = useState("1000");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    paymentsApi.config().then(setConfig, (err) => setError(errorMessage(err, "Could not load payments.")));
  }, []);

  const inr = Number(amount);
  const rate = config?.inrPerUsd;
  const usd = rate ? Math.floor((inr * 10_000) / Math.round(rate * 100)) / 100 : 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setBusy(true);
    let order;
    try {
      await loadCheckout();
      order = await paymentsApi.createOrder(inr);
    } catch (err) {
      setBusy(false);
      return setError(errorMessage(err, "Could not open Razorpay. Check your connection and try again."));
    }

    // Our dialog has to close first, or it would sit on top of Razorpay's window.
    closeDialog();
    const result = await openCheckout(order, user);
    const { refresh } = useAccountStore.getState();
    if (!result) {
      notify("Deposit not completed");
      return refresh();
    }
    try {
      const { status, usd: added } = await paymentsApi.verify(result);
      if (status !== "COMPLETED") throw new Error("pending");
      notify(`Deposit complete. $${formatMoney(added!)} added`);
    } catch {
      set({ accountTab: "deposits", accountOpen: true });
      notify("Payment sent but not confirmed yet. Use Check status under Deposits.", "error");
    }
    refresh();
  };

  return (
    <Dialog title="Deposit" onClose={closeDialog}>
      <form onSubmit={submit} className="flex flex-col gap-4 px-5 pt-3 pb-5">
        {config?.testMode && <p className="text-dim">Razorpay test mode. No real money is charged.</p>}
        <label className="flex flex-col gap-1.5">
          Amount
          <span className="field">
            <span className="text-dim">₹</span>
            <input
              type="number" inputMode="numeric" required step={1} min={config?.minInr} max={config?.maxInr}
              value={amount} onChange={(e) => setAmount(e.target.value)}
            />
            <span className="text-dim">INR</span>
          </span>
        </label>
        {rate && (
          <dl className="grid grid-cols-[1fr_auto] gap-y-1 [&>dd]:text-right">
            <dt className="text-dim">You receive</dt>
            <dd className="font-medium">${formatMoney(usd)}</dd>
            <dt className="text-dim">Today's rate</dt>
            <dd>₹{rate.toFixed(2)} = $1</dd>
          </dl>
        )}
        {config && !config.enabled && <p className="text-down">Payments aren't set up on this server.</p>}
        {config?.enabled && !rate && (
          <p className="text-down">The exchange rate isn't available right now. Try again soon.</p>
        )}
        {error && <p role="alert" className="text-down">{error}</p>}
        <button type="submit" disabled={busy || !config?.enabled || !rate} className="btn btn-solid h-10">
          Continue to payment
        </button>
      </form>
    </Dialog>
  );
}

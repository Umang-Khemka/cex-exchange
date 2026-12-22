import { useState, type FormEvent } from "react";
import { errorMessage } from "../api/client";
import { exchange } from "../api/exchange";
import { formatQty } from "../lib/format";
import { useAccountStore } from "../store/accountStore";
import { useUiStore } from "../store/uiStore";
import { Dialog } from "./Dialog";

export function TestFundsDialog() {
  const { closeDialog, notify } = useUiStore();
  const balances = useAccountStore((s) => s.balances);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const asset = String(form.get("asset"));
    const amount = Number(form.get("amount"));
    setBusy(true);
    try {
      await exchange.deposit(asset, amount);
      await useAccountStore.getState().refresh();
      notify(`Added ${formatQty(amount)} ${asset}`);
      closeDialog();
    } catch (err) {
      setError(errorMessage(err, "Could not add funds."));
      setBusy(false);
    }
  };

  return (
    <Dialog title="Add test funds" onClose={closeDialog}>
      <form onSubmit={submit} className="flex flex-col gap-4 px-6 pt-3 pb-6">
        <p className="text-dim">Credited straight away. No real money is involved.</p>
        <label className="flex flex-col gap-1.5">
          Asset
          <span className="field">
            <select name="asset" className="[&>option]:bg-panel">
              {Object.keys(balances).map((asset) => <option key={asset}>{asset}</option>)}
            </select>
          </span>
        </label>
        <label className="flex flex-col gap-1.5">
          Amount
          <span className="field">
            <input name="amount" type="number" inputMode="decimal" min="0.000001" step="any" required />
          </span>
        </label>
        {error && <p role="alert" className="text-down">{error}</p>}
        <button type="submit" disabled={busy} className="btn btn-solid h-11">Add funds</button>
      </form>
    </Dialog>
  );
}

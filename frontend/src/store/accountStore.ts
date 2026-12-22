import { create } from "zustand";
import { exchange } from "../api/exchange";
import { socket } from "../lib/websocket";
import type { Balance, Fill, Order } from "../types";
import { useAuthStore } from "./authStore";

interface AccountState {
  loaded: boolean;
  balances: Record<string, Balance>;
  orders: Order[];
  fills: Fill[];
  refresh: () => Promise<void>;
  /** Orders are written to the database in the background, so look again shortly after. */
  refreshSoon: () => void;
  clear: () => void;
}

const EMPTY = { loaded: false, balances: {}, orders: [], fills: [] };

let loading = false;
let again = false;

export const useAccountStore = create<AccountState>((set, get) => ({
  ...EMPTY,

  // Updates can arrive in bursts. Only one load runs at a time, and one more
  // follows if something changed meanwhile, so an old reply never wins.
  refresh: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return;
    if (loading) {
      again = true;
      return;
    }
    loading = true;
    try {
      const [balances, orders, fills] = await Promise.all([
        exchange.balances(),
        exchange.orders(),
        exchange.fills(),
      ]);
      if (useAuthStore.getState().user?.id === userId) set({ loaded: true, balances, orders, fills });
    } catch {
      // Keep the last known values. An expired session is handled by the auth store.
    } finally {
      loading = false;
      if (again) {
        again = false;
        get().refresh();
      }
    }
  },

  refreshSoon: () => {
    get().refresh();
    setTimeout(() => get().refresh(), 1200);
  },

  clear: () => set(EMPTY),
}));

socket.on("account", () => useAccountStore.getState().refresh());

export const isOpen = (order: Order) => order.status === "OPEN" || order.status === "PARTIALLY_FILLED";

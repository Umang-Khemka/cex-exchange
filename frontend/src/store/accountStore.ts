import { create } from "zustand";
import { paymentsApi } from "../api/payments";
import { exchange } from "../api/exchange";
import { socket } from "../lib/websocket";
import type { Balance, Fill, Order, Payment, Position } from "../types";
import { useAuthStore } from "./authStore";

interface AccountState {
  loaded: boolean;
  balances: Record<string, Balance>;
  positions: Record<string, Position>;
  openOrders: Order[];
  /** The newest `limit` orders of any status. Fills and payments are cut off the same way. */
  orders: Order[];
  fills: Fill[];
  payments: Payment[];
  limit: number;
  showMore: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Orders are written to the database in the background, so look again shortly after. */
  refreshSoon: () => void;
  clear: () => void;
}

const PAGE = 50;
export const MAX_ROWS = 500; // the most the backend returns

const EMPTY = { loaded: false, balances: {}, positions: {}, openOrders: [], orders: [], fills: [], payments: [], limit: PAGE };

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
      const { limit } = get();
      const [balances, positions, openOrders, orders, fills, payments] = await Promise.all([
        exchange.balances(),
        exchange.positions(),
        exchange.orders({ status: "open" }),
        exchange.orders({ limit }),
        exchange.fills(limit),
        paymentsApi.history(limit),
      ]);
      if (useAuthStore.getState().user?.id === userId) set({ loaded: true, balances, positions, openOrders, orders, fills, payments });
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

  showMore: () => {
    set((s) => ({ limit: Math.min(s.limit + PAGE, MAX_ROWS) }));
    return get().refresh();
  },

  clear: () => set(EMPTY),
}));

socket.on("account", () => useAccountStore.getState().refresh());

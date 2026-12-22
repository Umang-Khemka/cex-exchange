import { create } from "zustand";
import { exchange } from "../api/exchange";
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

export const useAccountStore = create<AccountState>((set, get) => ({
  ...EMPTY,

  refresh: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return;
    try {
      const [balances, orders, fills] = await Promise.all([
        exchange.balances(),
        exchange.orders(),
        exchange.fills(),
      ]);
      if (useAuthStore.getState().user?.id === userId) set({ loaded: true, balances, orders, fills });
    } catch {
      // Keep the last known values. An expired session is handled by the auth store.
    }
  },

  refreshSoon: () => {
    get().refresh();
    setTimeout(() => get().refresh(), 1200);
  },

  clear: () => set(EMPTY),
}));

export const isOpen = (order: Order) => order.status === "OPEN" || order.status === "PARTIALLY_FILLED";

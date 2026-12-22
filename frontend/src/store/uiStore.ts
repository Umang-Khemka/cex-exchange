import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Interval } from "../lib/intervals";
import type { OrderSide, OrderType } from "../types";

export type ChartStyle = "candles" | "line" | "area";
export type AccountTab = "open" | "history" | "fills" | "balances" | "deposits";
export type MobileView = "chart" | "trade" | "book" | "account";
export type DialogName = "search" | "deposit" | "testFunds";

export interface TicketDraft {
  side: OrderSide;
  type: OrderType;
  price: string;
  qty: string;
}

const EMPTY_DRAFT: TicketDraft = { side: "BUY", type: "LIMIT", price: "", qty: "" };

interface UiState {
  // saved between visits
  symbol: string;
  interval: Interval;
  chartStyle: ChartStyle;
  sideWidth: number;
  sideOpen: boolean;
  accountHeight: number;
  accountOpen: boolean;
  accountTab: AccountTab;

  // this visit only
  dialog: { name: DialogName; note?: string } | null;
  toast: { id: number; text: string; tone: "info" | "error" } | null;
  mobileView: MobileView;
  drafts: Record<string, TicketDraft>;

  set: (patch: Partial<UiState>) => void;
  openDialog: (name: DialogName, note?: string) => void;
  closeDialog: () => void;
  notify: (text: string, tone?: "info" | "error") => void;
  editDraft: (symbol: string, patch: Partial<TicketDraft>) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      symbol: "sol",
      interval: "1h",
      chartStyle: "candles",
      sideWidth: 320,
      sideOpen: true,
      accountHeight: 220,
      accountOpen: true,
      accountTab: "open",

      dialog: null,
      toast: null,
      mobileView: "chart",
      drafts: {},

      set,
      openDialog: (name, note) => set({ dialog: { name, note } }),
      closeDialog: () => set({ dialog: null }),
      notify: (text, tone = "info") => {
        const id = Date.now();
        set({ toast: { id, text, tone } });
        setTimeout(() => {
          if (get().toast?.id === id) set({ toast: null });
        }, 5000);
      },
      editDraft: (symbol, patch) =>
        set((s) => ({
          drafts: { ...s.drafts, [symbol]: { ...(s.drafts[symbol] ?? EMPTY_DRAFT), ...patch } },
        })),
    }),
    {
      name: "cex-layout",
      partialize: ({ symbol, interval, chartStyle, sideWidth, sideOpen, accountHeight, accountOpen, accountTab }) => ({
        symbol, interval, chartStyle, sideWidth, sideOpen, accountHeight, accountOpen, accountTab,
      }),
    },
  ),
);

export const useDraft = (symbol: string) => useUiStore((s) => s.drafts[symbol] ?? EMPTY_DRAFT);

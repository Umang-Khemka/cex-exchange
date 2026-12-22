import { ArrowDownToLine, ClipboardList, History, ReceiptText, Wallet } from "lucide-react";
import type { AccountTab } from "../store/uiStore";

/** Each section has its own page and a quick view below the chart. */
export const ACCOUNT_PAGES = [
  {
    id: "open", path: "/open-orders", label: "Open orders", icon: ClipboardList,
    about: "Orders waiting for someone to trade with them.",
    empty: "No open orders. A limit order waits here until someone trades with it.",
  },
  {
    id: "history", path: "/order-history", label: "Order history", icon: History,
    about: "Every order you've placed, newest first.",
    empty: "You haven't placed an order yet.",
  },
  {
    id: "fills", path: "/fills", label: "Fills", icon: ReceiptText,
    about: "Every completed trade, with its price and fee.",
    empty: "No fills yet. Every completed trade is listed here with its fee.",
  },
  {
    id: "balances", path: "/balances", label: "Balances", icon: Wallet,
    about: "What you own, valued at the last traded price.",
    empty: "No balances.",
  },
  {
    id: "deposits", path: "/deposits", label: "Deposits", icon: ArrowDownToLine,
    about: "Money you've added, and payments you didn't finish.",
    empty: "No deposits yet. Add money with UPI, card or netbanking.",
  },
] as const satisfies readonly { id: AccountTab; path: string; label: string; icon: unknown; about: string; empty: string }[];

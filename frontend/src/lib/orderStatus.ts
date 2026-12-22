import type { Order } from "../types";

export const STATUS: Record<Order["status"], string> = {
  OPEN: "Open",
  PARTIALLY_FILLED: "Partly filled",
  FILLED: "Filled",
  CANCELLED: "Cancelled",
};

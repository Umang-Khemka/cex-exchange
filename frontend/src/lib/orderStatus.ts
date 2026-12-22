import type { Order, Payment } from "../types";

export const STATUS: Record<Order["status"], string> = {
  OPEN: "Open",
  PARTIALLY_FILLED: "Partly filled",
  FILLED: "Filled",
  CANCELLED: "Cancelled",
};

export const PAYMENT_STATUS: Record<Payment["status"], string> = {
  PENDING: "Not completed",
  COMPLETED: "Completed",
  FAILED: "Failed",
};

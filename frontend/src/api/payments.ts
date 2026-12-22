import { http } from "./client";
import type { Payment, User } from "../types";

interface PaymentConfig {
  enabled: boolean;
  testMode: boolean;
  inrPerUsd: number | null; // null when no rate is available
  minInr: number;
  maxInr: number;
}

interface CheckoutOrder {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  usd: number;
}

interface CheckoutResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface PaymentResult {
  status: Payment["status"];
  usd?: number;
}

export const paymentsApi = {
  config: () => http.get<PaymentConfig>("/payments/config").then((r) => r.data),
  history: (limit: number) => http.get<Payment[]>("/payments/history", { params: { limit } }).then((r) => r.data),
  createOrder: (amount: number) =>
    http.post<CheckoutOrder>("/payments/create-order", { amount }).then((r) => r.data),
  verify: (result: CheckoutResult) => http.post<PaymentResult>("/payments/verify", result).then((r) => r.data),
  check: (orderId: string) => http.post<PaymentResult>(`/payments/${orderId}/check`).then((r) => r.data),
};

declare global {
  interface Window {
    Razorpay?: new (options: object) => { open: () => void };
  }
}

/** Loads Razorpay's checkout script the first time it is needed. */
export function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load Razorpay"));
    };
    document.head.append(script);
  });
}

/** Opens Razorpay's payment window. Resolves with null if the user closes it. */
export function openCheckout(order: CheckoutOrder, user: User): Promise<CheckoutResult | null> {
  return new Promise((resolve) => {
    new window.Razorpay!({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount * 100,
      currency: order.currency,
      name: "CEX Trade",
      description: `Deposit $${order.usd.toFixed(2)}`,
      prefill: { name: user.username, email: user.email },
      theme: { color: "#22ab94" },
      handler: resolve,
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}

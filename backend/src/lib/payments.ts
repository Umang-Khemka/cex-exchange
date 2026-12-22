import crypto from "crypto";
import { prisma } from "./db.js";
import { store } from "./store.js";
import { wsManager } from "./websocket.js";

export const MIN_INR = 100;
export const MAX_INR = 100_000;

/** Rupees to dollars, rounded down to the cent. */
export const toUsd = (inr: number, inrPerUsd: number) =>
  Math.floor((inr * 10_000) / Math.round(inrPerUsd * 100)) / 100;

export function hasValidSignature(body: string | Buffer, signature: unknown, secret: string): boolean {
  if (typeof signature !== "string") return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(body).digest("hex"));
  const received = Buffer.from(signature);
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

/**
 * Credits a captured payment. Safe to call any number of times, from the browser
 * and the webhook at once: only the call that completes the payment adds money.
 */
export async function creditPayment(captured: { orderId: string; paymentId: string; paise: number; currency: string }) {
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: captured.orderId } });
  if (!payment) return null;

  const inr = Number(payment.amount);
  if (captured.paise !== Math.round(inr * 100) || captured.currency !== payment.currency) {
    throw new Error(`Payment ${captured.paymentId} does not match order ${captured.orderId}`);
  }

  const { userId, asset } = payment;
  const usd = Number(payment.credit);
  const credited = await prisma.$transaction(async (tx) => {
    const { count } = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "COMPLETED" } },
      data:  { status: "COMPLETED", razorpayPaymentId: captured.paymentId },
    });
    if (count === 0) return false;
    await tx.balance.upsert({
      where:  { userId_asset: { userId, asset } },
      update: { available: { increment: usd } },
      create: { userId, asset, available: usd, locked: 0 },
    });
    return true;
  });

  if (credited) {
    store.adjustBalance(userId, asset, usd, 0);
    wsManager.sendAccountUpdate(userId);
  }
  return usd;
}

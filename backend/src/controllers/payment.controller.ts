import { Request, Response } from "express";
import { razorpay } from "../lib/razorpay.js";
import { prisma } from "../lib/db.js";
import { historyLimit } from "../lib/historyLimit.js";
import { getInrPerUsd } from "../lib/fxRate.js";
import { creditPayment, hasValidSignature, MAX_INR, MIN_INR, toUsd } from "../lib/payments.js";

const NOT_SET_UP = { message: "Payments aren't set up on this server" };

const logError = (where: string, error: any) =>
  // Razorpay errors carry their text in `error.description`
  console.log(`Error in ${where} controller`, error?.error?.description ?? error?.message);

// GET /api/payments/config
export const getConfig = async (_req: Request, res: Response) => {
  res.status(200).json({
    enabled:   razorpay !== null,
    testMode:  razorpay?.keyId.startsWith("rzp_test_") ?? false,
    inrPerUsd: await getInrPerUsd(), // null when no rate is available
    minInr:    MIN_INR,
    maxInr:    MAX_INR,
  });
};

// POST /api/payments/create-order
export const createOrder = async (req: Request, res: Response) => {
  const { amount } = req.body ?? {}; // whole rupees
  const userId = req.user!.id;

  try {
    if (!razorpay) return res.status(503).json(NOT_SET_UP);
    if (!Number.isInteger(amount) || amount < MIN_INR || amount > MAX_INR) {
      return res.status(400).json({
        message: `Enter a whole amount from ₹${MIN_INR} to ₹${MAX_INR.toLocaleString("en-IN")}`,
      });
    }

    const rate = await getInrPerUsd();
    if (rate === null) {
      return res.status(503).json({ message: "The exchange rate isn't available right now. Try again soon." });
    }
    const usd = toUsd(amount, rate); // fixed now, so the user gets what they were shown

    const order = await razorpay.client.orders.create({
      amount:   amount * 100, // paise
      currency: "INR",
      receipt:  `receipt_${userId}_${Date.now()}`,
    });
    await prisma.payment.create({
      data: { userId, razorpayOrderId: order.id, amount, credit: usd, currency: "INR", status: "PENDING", asset: "USD" },
    });

    res.status(201).json({ orderId: order.id, amount, currency: "INR", keyId: razorpay.keyId, usd });
  } catch (error: any) {
    logError("createOrder", error);
    res.status(502).json({ message: "Could not start the payment. Try again." });
  }
};

/** Asks Razorpay whether an order was paid, and credits it if so. Returns the USD added, or null. */
async function settleOrder({ client }: NonNullable<typeof razorpay>, orderId: string) {
  const { items } = await client.orders.fetchPayments(orderId);
  let paid = items.find((p) => p.status === "captured");
  const authorized = items.find((p) => p.status === "authorized");
  if (!paid && authorized) {
    paid = await client.payments.capture(authorized.id, Number(authorized.amount), authorized.currency);
  }
  if (!paid) return null;
  return creditPayment({ orderId, paymentId: paid.id, paise: Number(paid.amount), currency: paid.currency });
}

// POST /api/payments/verify — the browser calls this after a payment
export const verifyPayment = async (req: Request, res: Response) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body ?? {};

  try {
    if (!razorpay) return res.status(503).json(NOT_SET_UP);
    if (!hasValidSignature(`${orderId}|${paymentId}`, signature, razorpay.keySecret)) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }
    const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
    if (!payment || payment.userId !== req.user!.id) {
      return res.status(404).json({ message: "Payment not found" });
    }

    const usd = await settleOrder(razorpay, orderId);
    if (usd === null) return res.status(202).json({ status: "PENDING" });
    res.status(200).json({ status: "COMPLETED", usd });
  } catch (error: any) {
    logError("verifyPayment", error);
    res.status(502).json({ message: "Could not confirm the payment yet" });
  }
};

// POST /api/payments/:orderId/check — for payments the browser never got to confirm
export const checkPayment = async (req: Request, res: Response) => {
  const orderId = req.params.orderId as string;

  try {
    if (!razorpay) return res.status(503).json(NOT_SET_UP);
    const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
    if (!payment || payment.userId !== req.user!.id) {
      return res.status(404).json({ message: "Payment not found" });
    }
    if (payment.status === "COMPLETED") {
      return res.status(200).json({ status: "COMPLETED", usd: Number(payment.credit) });
    }

    const usd = await settleOrder(razorpay, orderId);
    res.status(200).json(usd === null ? { status: payment.status } : { status: "COMPLETED", usd });
  } catch (error: any) {
    logError("checkPayment", error);
    res.status(502).json({ message: "Could not check the payment. Try again." });
  }
};

// POST /api/payments/webhook — Razorpay calls this directly
export const webhook = async (req: Request, res: Response) => {
  const secret = process.env.WEBHOOK_SECRET;

  try {
    if (!secret) return res.status(503).json(NOT_SET_UP);
    // The signature covers the exact bytes sent, not the re-serialised JSON.
    if (!req.rawBody || !hasValidSignature(req.rawBody, req.headers["x-razorpay-signature"], secret)) {
      return res.status(400).json({ message: "Invalid webhook signature" });
    }

    const { event, payload } = req.body;
    const entity = payload?.payment?.entity;
    if (event === "payment.captured") {
      await creditPayment({
        orderId: entity.order_id, paymentId: entity.id, paise: entity.amount, currency: entity.currency,
      });
    } else if (event === "payment.failed") {
      // The user can still retry the same order, so this never overrides a completed payment.
      await prisma.payment.updateMany({
        where: { razorpayOrderId: entity.order_id, status: "PENDING" },
        data:  { status: "FAILED" },
      });
    }
    res.status(200).json({ message: "Webhook processed" });
  } catch (error: any) {
    logError("webhook", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/payments/history?limit=50
export const getPaymentHistory = async (req: Request, res: Response) => {
  try {
    const payments = await prisma.payment.findMany({
      where:   { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take:    historyLimit(req.query.limit),
    });
    res.status(200).json(
      payments.map((p) => ({
        orderId:   p.razorpayOrderId,
        inr:       Number(p.amount),
        usd:       Number(p.credit),
        status:    p.status,
        createdAt: p.createdAt,
      })),
    );
  } catch (error: any) {
    logError("getPaymentHistory", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

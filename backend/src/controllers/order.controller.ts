import { Request, Response } from "express";
import { prisma } from "../lib/db.js";
import { store } from "../lib/store.js";
import { OrderRejected } from "../lib/engine.js";
import { submitCancel, submitOrder } from "../lib/orders.js";
import { isAmount } from "../lib/money.js";
import type { CreateOrderBody } from "../types/index.js";
import { canAddTestFunds } from "../lib/testFunds.js";
import { historyLimit } from "../lib/historyLimit.js";
import { summarizeTrades, type Trade } from "../lib/profit.js";

// POST /api/orders
export const placeOrder = async (req: Request, res: Response) => {
  const { market, price, qty, type, side } = (req.body ?? {}) as CreateOrderBody;
  const userId = req.user!.id;

  try {
    if (type !== "LIMIT" && type !== "MARKET") {
      return res.status(400).json({ message: "type must be LIMIT or MARKET" });
    }
    if (side !== "BUY" && side !== "SELL") {
      return res.status(400).json({ message: "side must be BUY or SELL" });
    }
    if (!isAmount(qty)) {
      return res.status(400).json({ message: "Amount must be a positive number with up to 8 decimals" });
    }
    if (type === "LIMIT" && !isAmount(price)) {
      return res.status(400).json({ message: "Price must be a positive number with up to 8 decimals" });
    }
    if (typeof market !== "string" || !store.getMarket(market)) {
      return res.status(404).json({ message: "Market not found" });
    }

    const { order, trades, saved } = submitOrder({ userId, market, price, qty, type, side });
    await saved;

    res.status(201).json({
      message:      "Order placed",
      orderId:      order.id,
      status:       order.status,
      price:        order.price,
      filledQty:    order.filledQty,
      remainingQty: Number((order.qty - order.filledQty).toFixed(8)),
      fills:        trades.length,
    });
  } catch (error: any) {
    if (error instanceof OrderRejected) return res.status(400).json({ message: error.message });
    console.log("Error in placeOrder controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// DELETE /api/orders/:id
export const cancelOrder = async (req: Request, res: Response) => {
  const orderId = Number(req.params.id);

  try {
    const cancelled = submitCancel(orderId, req.user!.id);
    if (!cancelled) {
      return res.status(404).json({ message: "This order is no longer open" });
    }
    await cancelled.saved;

    res.status(200).json({ message: "Order cancelled" });
  } catch (error: any) {
    console.log("Error in cancelOrder controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/orders?limit=50, or ?status=open for every open order
export const getOrders = async (req: Request, res: Response) => {
  try {
    const openOnly = req.query.status === "open";
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id, ...(openOnly && { status: { in: ["OPEN", "PARTIALLY_FILLED"] } }) },
      orderBy: { createdAt: "desc" },
      ...(!openOnly && { take: historyLimit(req.query.limit) }),
    });
    res.status(200).json(orders);
  } catch (error: any) {
    console.log("Error in getOrders controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/orders/fills?limit=50
export const getFills = async (req: Request, res: Response) => {
  try {
    const fills = await prisma.fill.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: historyLimit(req.query.limit),
    });
    res.status(200).json(fills);
  } catch (error: any) {
    console.log("Error in getFills controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/orders/positions — per market, what all of the user's trades add up to
export const getPositions = async (req: Request, res: Response) => {
  try {
    const fills = await prisma.fill.findMany({
      where: { userId: req.user!.id },
      orderBy: { id: "asc" },
      select: { asset: true, side: true, price: true, qty: true, fee: true, feeAsset: true },
    });
    const byMarket: Record<string, Trade[]> = {};
    for (const f of fills) {
      (byMarket[f.asset] ??= []).push({
        side: f.side, feeAsset: f.feeAsset, price: Number(f.price), qty: Number(f.qty), fee: Number(f.fee),
      });
    }
    res.status(200).json(
      Object.fromEntries(Object.entries(byMarket).map(([market, trades]) => [market, summarizeTrades(trades)])),
    );
  } catch (error: any) {
    console.log("Error in getPositions controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/orders/balance
export const getBalance = (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const assets = ["USD", "SOL", "BTC", "AXIS"];
    const balance: Record<string, any> = {};

    for (const asset of assets) {
      try {
        balance[asset] = store.getBalance(userId, asset);
      } catch {
        balance[asset] = { available: 0, locked: 0 };
      }
    }

    res.status(200).json(balance);
  } catch (error: any) {
    console.log("Error in getBalance controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// POST /api/orders/deposit — free test funds, for one account only
export const deposit = async (req: Request, res: Response) => {
  const { asset, amount } = req.body;
  const userId = req.user!.id;

  try {
    if (!canAddTestFunds(req.user!.email)) {
      return res.status(403).json({ message: "This account can't add test funds" });
    }
    if (!["USD", "SOL", "BTC", "AXIS"].includes(asset) || !isAmount(amount)) {
      return res.status(400).json({ message: "A valid asset and amount are required" });
    }

    // update DB
    await prisma.balance.upsert({
      where: { userId_asset: { userId, asset } },
      update: { available: { increment: amount } },
      create: { userId, asset, available: amount, locked: 0 },
    });

    // update RAM
    store.adjustBalance(userId, asset, amount, 0);

    res.status(200).json({
      message: `Deposited ${amount} ${asset}`,
      balance: store.getBalance(userId, asset),
    });
  } catch (error: any) {
    console.log("Error in deposit controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

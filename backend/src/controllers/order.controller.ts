import { Request, Response } from "express";
import { prisma } from "../lib/db.js";
import { store } from "../lib/store.js";
import { cancelOrder as cancelInBook, OrderRejected, placeOrder as matchOrder } from "../lib/engine.js";
import { isAmount } from "../lib/money.js";
import type { CreateOrderBody, DbJob } from "../types/index.js";
import { wsManager } from "../lib/websocket.js";
import { dbQueue } from "../lib/queue.js";

const save = (job: DbJob) => dbQueue.add(job.type, job);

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

    const ts = Date.now();
    const result = matchOrder({ orderId: store.generateOrderId(), userId, market, price, qty, type, side });
    // Queued in the same tick as the match, so writes keep the matching order.
    const saved = save({ type: "PLACE_ORDER", data: { ...result, ts } });

    for (const trade of result.trades) wsManager.broadcastTrade(market, { ...trade, side, ts });
    wsManager.broadcastOrderbook(market, store.publicOrderbook(market));
    await saved;

    const { order } = result;
    res.status(201).json({
      message:      "Order placed",
      orderId:      order.id,
      status:       order.status,
      price:        order.price,
      filledQty:    order.filledQty,
      remainingQty: Number((order.qty - order.filledQty).toFixed(8)),
      fills:        result.trades.length,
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
    // The book in memory is always current; the database can be a moment behind.
    const cancelled = cancelInBook(orderId, req.user!.id);
    if (!cancelled) {
      return res.status(404).json({ message: "This order is no longer open" });
    }

    const saved = save({ type: "CANCEL_ORDER", data: { orderId, balance: cancelled.balance } });
    wsManager.broadcastOrderbook(cancelled.market, store.publicOrderbook(cancelled.market));
    await saved;

    res.status(200).json({ message: "Order cancelled" });
  } catch (error: any) {
    console.log("Error in cancelOrder controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/orders
export const getOrders = async (req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.status(200).json(orders);
  } catch (error: any) {
    console.log("Error in getOrders controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/orders/fills
export const getFills = async (req: Request, res: Response) => {
  try {
    const fills = await prisma.fill.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.status(200).json(fills);
  } catch (error: any) {
    console.log("Error in getFills controller", error.message);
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

// POST /api/orders/deposit
export const deposit = async (req: Request, res: Response) => {
  const { asset, amount } = req.body;
  const userId = req.user!.id;

  try {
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

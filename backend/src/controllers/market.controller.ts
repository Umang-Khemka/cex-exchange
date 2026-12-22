import { Request, Response } from "express";
import { prisma } from "../lib/db.js";
import { store  } from "../lib/store.js";
import { getTicker as readTicker } from "../lib/ticker.js";
import { simulationEnabled } from "../simulation/index.js";

// GET /api/markets
export const getMarkets = async (_req: Request, res: Response) => {
  try {
    const markets = await prisma.market.findMany();
    const simulated = simulationEnabled(); // shown to users, so invented prices are never mistaken for real ones
    res.status(200).json(markets.map((m) => ({ ...m, simulated })));
  } catch (error: any) {
    console.log("Error in getMarkets controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/markets/:symbol/orderbook
export const getOrderbook = (req: Request, res: Response) => {
  try {
    const symbol = req.params.symbol as string;
    res.status(200).json(store.publicOrderbook(symbol));
  } catch (error: any) {
    console.log("Error in getOrderbook controller", error.message);
    res.status(404).json({ message: error.message });
  }
};

// GET /api/markets/:symbol/candles?interval=ONE_HOUR&from=...&to=...
export const getCandles = async (req: Request, res: Response) => {
  try {
    const symbol = req.params.symbol as string;
    const interval    = (req.query.interval as string) || "ONE_HOUR";
    const from        = req.query.from ? new Date(req.query.from as string) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const to          = req.query.to   ? new Date(req.query.to   as string) : new Date();
    const limit       = req.query.limit ? Number(req.query.limit) : 200;

    const candles = await prisma.candle.findMany({
      where:   { market: symbol, interval: interval as any, timestamp: { gte: from, lte: to } },
      orderBy: { timestamp: "asc" },
      take:    limit,
    });

    res.status(200).json(candles);
  } catch (error: any) {
    console.log("Error in getCandles controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// GET /api/markets/:symbol/ticker
export const getTicker = async (req: Request, res: Response) => {
  try {
    res.status(200).json(await readTicker(req.params.symbol as string));
  } catch (error: any) {
    console.log("Error in getTicker controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

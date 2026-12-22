import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { prisma } from "./lib/db.js";
import { store } from "./lib/store.js";
import { mulCeil } from "./lib/money.js";
import { wsManager } from "./lib/websocket.js";
import authRoutes from "./routes/auth.routes.js";
import orderRoutes from "./routes/order.routes.js";
import marketRoutes from "./routes/market.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import { startDbWorker, waitForPendingWrites } from "./workers/dbWorker.js";
import { startSimulation } from "./simulation/index.js";
import { globalLimiter, authLimiter } from "./middlewares/rateLimiter.js";

startDbWorker(); // start the DB worker for async writes

const app = express();
const PORT = process.env.PORT || 3000;
const server = http.createServer(app); // http server wrapping express

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
// keep the original bytes: Razorpay signs those, not the parsed JSON
app.use(express.json({ verify: (req, _res, buf) => { (req as express.Request).rawBody = buf; } }));
app.use(cookieParser());
app.use(globalLimiter);

// only credential attempts are strictly limited — /me runs on every page load
app.use(["/api/auth/login", "/api/auth/register"], authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/markets", marketRoutes);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

async function bootstrap() {
  await waitForPendingWrites();

  const markets = await prisma.market.findMany();
  markets.forEach((m) => {
    store.initMarket(m.symbol);
    store.setMarket(m.symbol, {
      id: m.id,
      baseAsset: m.baseAsset,
      quoteAsset: m.quoteAsset,
    });
  });

  for (const { symbol } of markets) {
    const lastFill = await prisma.fill.findFirst({ where: { asset: symbol }, orderBy: { id: "desc" } });
    if (lastFill) store.setLastTradedPrice(symbol, Number(lastFill.price));
  }

  const openOrders = await prisma.order.findMany({
    where: { status: { in: ["OPEN", "PARTIALLY_FILLED"] } },
    orderBy: { id: "asc" },
  });
  for (const o of openOrders) {
    const remainingQty = Number(o.qty.minus(o.filledQty));
    const level = {
      orderId: o.id,
      userId: o.userId,
      price: Number(o.price),
      qty: remainingQty,
      locked: o.side === "BUY" ? mulCeil(remainingQty, Number(o.price)) : remainingQty,
    };
    if (o.side === "BUY") store.addBid(o.market, level);
    else store.addAsk(o.market, level);
  }

  const lastOrder = await prisma.order.findFirst({
    orderBy: { id: "desc" },
  });
  store.setOrderIdCounter(lastOrder?.id ?? 0);
  console.log(`✅ Order ID counter set to ${lastOrder?.id ?? 0}`);

  const balances = await prisma.balance.findMany();
  for (const b of balances) {
    store.initUserBalance(b.userId, b.asset, Number(b.available));
    const bal = store.getBalance(b.userId, b.asset);
    bal.available = Number(b.available);
    bal.locked = Number(b.locked);
  }

  console.log(
    `✅ ${markets.length} markets | ${openOrders.length} open orders loaded`,
  );

  // init WebSocket BEFORE server starts listening
  wsManager.init(server);

  server.listen(PORT, () => {
    console.log(`🚀 http://localhost:${PORT}`);
    console.log(`🔌 WebSocket ready on ws://localhost:${PORT}`);
    startSimulation().catch((error) => console.error("❌ Simulation failed to start:", error.message));
  });
}

bootstrap().catch((err) => {
  console.error("Bootstrap failed:", err);
  process.exit(1);
});

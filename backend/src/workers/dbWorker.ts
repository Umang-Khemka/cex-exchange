import { Worker } from "bullmq";
import type { Prisma } from "../generated/prisma/client.js";
import { redis } from "../lib/redis.js";
import { prisma } from "../lib/db.js";
import { dbQueue } from "../lib/queue.js";
import { updateCandles } from "../lib/candle.js";
import { wsManager } from "../lib/websocket.js";
import type { BalanceChange, DbJob } from "../types/index.js";

type Tx = Prisma.TransactionClient;

async function saveBalance(tx: Tx, { userId, asset, available, locked }: BalanceChange) {
  await tx.balance.upsert({
    where:  { userId_asset: { userId, asset } },
    update: { available: { increment: available }, locked: { increment: locked } },
    create: { userId, asset, available, locked },
  });
}

// Each job is one transaction that first checks whether it was already applied,
// so a retry can never count a trade twice. Returns the users whose account changed.
async function savePlacedOrder(tx: Tx, data: Extract<DbJob, { type: "PLACE_ORDER" }>["data"]) {
  const { order, makerFills, fills, balances, trades, ts } = data;
  const users = [...new Set([order.userId, ...fills.map((f) => f.userId)])];
  if (await tx.order.findUnique({ where: { id: order.id } })) return users;

  const createdAt = new Date(ts);
  await tx.order.create({ data: { ...order, createdAt } });

  for (const { orderId, qty } of makerFills) {
    // throws if that order isn't saved yet, which puts this job back in the queue
    const maker = await tx.order.update({
      where: { id: orderId },
      data:  { filledQty: { increment: qty } },
    });
    if (maker.status !== "CANCELLED") {
      await tx.order.update({
        where: { id: orderId },
        data:  { status: maker.filledQty.gte(maker.qty) ? "FILLED" : "PARTIALLY_FILLED" },
      });
    }
  }

  if (fills.length > 0) {
    await tx.fill.createMany({ data: fills.map((f) => ({ ...f, createdAt })) });
    await tx.feeCollection.createMany({
      data: fills
        .filter((f) => f.fee > 0)
        .map((f) => ({ asset: f.feeAsset, amount: f.fee, fillType: f.fillType, userId: f.userId, createdAt })),
    });
  }
  for (const change of balances) await saveBalance(tx, change);
  await updateCandles(tx, { marketId: order.marketId, market: order.market, trades, ts });
  return users;
}

async function saveCancelledOrder(tx: Tx, data: Extract<DbJob, { type: "CANCEL_ORDER" }>["data"]) {
  const order = await tx.order.findUniqueOrThrow({ where: { id: data.orderId } });
  if (order.status !== "CANCELLED") {
    await tx.order.update({ where: { id: data.orderId }, data: { status: "CANCELLED" } });
    await saveBalance(tx, data.balance);
  }
  return [order.userId];
}

export function startDbWorker() {
  const worker = new Worker(
    "db-writes",
    async (job) => {
      const { type, data } = job.data as DbJob;
      const save = (run: (tx: Tx) => Promise<number[]>) => prisma.$transaction(run, { timeout: 30_000 });

      let users: number[];
      if (type === "PLACE_ORDER") users = await save((tx) => savePlacedOrder(tx, data));
      else if (type === "CANCEL_ORDER") users = await save((tx) => saveCancelledOrder(tx, data));
      else return console.warn(`Unknown job type: ${type}`);

      // Now that it's saved, tell those users to refresh.
      users.forEach((userId) => wsManager.sendAccountUpdate(userId));
    },
    {
      connection: redis.options,
      concurrency: 1, // orders must be saved in the order they were matched
      // pick up a job interrupted by a crash within seconds, however often it happens
      lockDuration: 10_000,
      stalledInterval: 5_000,
      maxStalledCount: 100,
    },
  );

  worker.on("failed", (job, err) => {
    const final = job && job.attemptsMade >= (job.opts.attempts ?? 1);
    console.error(`❌ Job ${job?.id} [${job?.data.type}] ${final ? "GAVE UP" : "will retry"}:`, err.message);
  });

  console.log("⚙️  DB worker started");
  return worker;
}

/** Waits until every queued write from the last run is saved, so memory can be rebuilt from the database. */
export async function waitForPendingWrites() {
  for (;;) {
    const counts = await dbQueue.getJobCounts("wait", "active", "delayed", "failed");
    if (counts.wait + counts.active + counts.delayed === 0) {
      if (counts.failed > 0) console.error(`❌ ${counts.failed} database writes failed for good and need a manual check`);
      return;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
}

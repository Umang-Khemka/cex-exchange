# ⚡ CEX Trade

A production-oriented Centralized Cryptocurrency Exchange (CEX) built from scratch with a focus on low latency, crash safety, and real-world trading system architecture.

---

## 🚀 Features

### Trading
- Spot trading with limit and market orders
- In-memory matching engine with price-time priority
- Self-trade prevention
- Partial fills and order cancellation
- Maker/taker distinction
- OHLCV candle generation on every fill (1m, 5m, 15m, 1h, 4h, 1d)
- Real-time ticker (24h stats)
- Average buy price, open profit and booked profit for each coin
- Optional market simulation: bots fill the order book and trade through the real engine
- Test deposits through Razorpay

### Performance
- RAM-first architecture — orderbook and balances live in memory
- RAM-generated order IDs — zero DB calls in critical path
- BullMQ + Redis for async DB writes — non-blocking order placement
- Redis AOF persistence — crash-safe job queue
- Market data cached in RAM — no DB lookup on order placement
- Single bulk queue job per order — all DB writes batched

### Real-time
- WebSocket server for live updates
- Market orderbook push on every change
- Live trade broadcast to market subscribers
- Personal balance updates on fill
- Order status updates

### Security
- Cookie-based JWT authentication
- Balance check before order placement
- Fund locking to prevent double spend
- Self-trade prevention
- Rate limiting (global, auth, order)
- Ownership verification on cancel

### Data
- PostgreSQL, local or hosted (such as Supabase)
- Prisma ORM with type-safe queries
- Full order, fill, balance, and candle history
- Bootstrap on restart — rebuilds RAM state from DB
- Crash recovery — open orders and balances reloaded on startup

---

## 🏗️ Architecture

```
cex-exchange/
├── backend/        # Trading engine, APIs, market simulation
├── frontend/       # React + Vite client
├── README.md
└── SETUP.md        # How to run it locally
```

### How an order flows through the system

```
POST /api/orders
    ↓
Validate + check balance (RAM)
    ↓
Matching engine runs (pure RAM, ~0ms)
    ↓
Push PLACE_ORDER to BullMQ (Redis, ~2ms)
    ↓
Broadcast orderbook + trades via WebSocket
    ↓
Response sent (~10ms total)

Meanwhile in background:
BullMQ Worker → writes order, fills, balances, candles to PostgreSQL in one transaction
```

### In-memory store structure

```js
balances = {
  userId: {
    "USD": { available: 1200, locked: 300 },
    "SOL": { available: 5, locked: 0 },
  }
}

orderbook = {
  "sol": {
    asks: [{ price, qty, orderId, userId }, ...], // LOW → HIGH
    bids: [{ price, qty, orderId, userId }, ...], // HIGH → LOW
    lastTradedPrice: 100
  }
}
```

---

## 🛠️ Tech Stack

### Backend
- **Node.js + Express** — HTTP server
- **TypeScript** — fully typed codebase
- **PostgreSQL** — persistent storage
- **Prisma ORM** — type-safe DB access
- **Redis (Docker)** — BullMQ job queue + AOF persistence
- **BullMQ** — async background job processing
- **WebSockets (ws)** — real-time push
- **bcryptjs** — password hashing
- **jsonwebtoken** — JWT auth

### Frontend
- **React + Vite** — UI framework
- **TypeScript** — type safety
- **Tailwind CSS** — styling
- **Zustand** — state management
- **Lightweight Charts** — candle charts

### Infrastructure
- **Docker** — PostgreSQL, and Redis with AOF enabled

---

## 📂 Project Structure

```
backend/
└── src/
    ├── controllers/           # Route handlers
    │   ├── auth.controller.ts
    │   ├── order.controller.ts
    │   ├── market.controller.ts
    │   └── payment.controller.ts
    ├── routes/                # Express routers
    ├── lib/                   # Core logic
    │   ├── store.ts           # In-memory orderbook + balances
    │   ├── engine.ts          # Matching engine
    │   ├── orders.ts          # Places and cancels orders, for people and bots
    │   ├── profit.ts          # Average buy price and booked profit
    │   ├── ticker.ts          # 24h stats
    │   ├── candle.ts          # OHLCV candle builder
    │   ├── money.ts           # Exact 8-decimal arithmetic
    │   ├── payments.ts        # Deposits
    │   ├── fxRate.ts          # USD/INR rate
    │   ├── queue.ts           # BullMQ queue
    │   └── websocket.ts       # WebSocket manager
    ├── simulation/            # Practice traders and made-up price history
    ├── workers/
    │   └── dbWorker.ts        # Background DB write processor
    ├── middlewares/
    │   ├── auth.ts            # JWT middleware
    │   └── rateLimiter.ts     # Rate limiting
    ├── types/
    │   └── index.ts           # Shared TypeScript types
    └── index.ts                # App entry + bootstrap

frontend/
└── src/
    ├── api/                   # HTTP client
    ├── components/            # Reusable UI components
    ├── pages/                 # Route pages
    ├── store/                 # State management
    ├── types/                 # Shared TypeScript types
    └── lib/                   # WebSocket client and utilities
```

---

## ⚙️ Getting Started

**First time? Follow [SETUP.md](SETUP.md).** You need Node.js 22.12+ and Docker.

Once it's set up, start it like this:

```bash
docker start cex-postgres cex-redis

# terminal 1
cd backend
npm run dev:sim    # with simulated trading, or `npm run dev` without

# terminal 2
cd frontend
npm run dev
```

Then open http://localhost:5173.

### Market simulation

With `npm run dev:sim` (or `SIMULATE_MARKET=on`), two practice accounts trade through the real engine, so you can trade with them. Markets with little history get made-up past candles. Prices are invented and the chart says so.

Made-up candles stay in the database, so use a separate database if you want to keep real history clean.

---

## 🔌 API Reference

### Auth

| Method | Endpoint             | Description       |
|--------|-----------------------|--------------------|
| POST   | `/api/auth/register`  | Register new user |
| POST   | `/api/auth/login`     | Login              |
| POST   | `/api/auth/logout`    | Logout             |
| GET    | `/api/auth/me`        | Get current user   |

### Orders

| Method | Endpoint                | Description     |
|--------|---------------------------|-------------------|
| POST   | `/api/orders`             | Place order       |
| DELETE | `/api/orders/:id`         | Cancel order       |
| GET    | `/api/orders`             | Order history       |
| GET    | `/api/orders/fills`       | Fill history        |
| GET    | `/api/orders/balance`     | Current balance     |
| GET    | `/api/orders/positions`   | Coins bought, their cost and booked profit, per market |
| POST   | `/api/orders/deposit`     | Add free test funds (one account only) |

### Payments (Razorpay)

| Method | Endpoint                         | Description                          |
|--------|----------------------------------|--------------------------------------|
| GET    | `/api/payments/config`           | Rate, limits and test mode           |
| POST   | `/api/payments/create-order`     | Start a deposit                      |
| POST   | `/api/payments/verify`           | Confirm a payment from the browser   |
| POST   | `/api/payments/:orderId/check`   | Re-check an unconfirmed payment      |
| GET    | `/api/payments/history`          | Deposit history                      |
| POST   | `/api/payments/webhook`          | Called by Razorpay                   |

Needs `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `backend/.env`. Live keys are refused unless `NODE_ENV=production`.

Only one account can add free test funds: the seeded `umang@example.com`, or whichever email `TEST_FUNDS_EMAIL` names. In production it is off unless that is set.

The webhook also needs `WEBHOOK_SECRET`. The USD/INR rate is a daily reference rate from Frankfurter, with [ExchangeRate-API](https://www.exchangerate-api.com) as a backup.

### Markets

| Method | Endpoint                          | Description        |
|--------|--------------------------------------|-----------------------|
| GET    | `/api/markets`                       | List all markets       |
| GET    | `/api/markets/:symbol/orderbook`     | Live orderbook           |
| GET    | `/api/markets/:symbol/candles`       | OHLCV candle data         |
| GET    | `/api/markets/:symbol/ticker`        | 24h ticker stats            |

### WebSocket

```
ws://localhost:3000
```

**Client → Server messages:**

```json
{ "type": "subscribe_market", "market": "sol" }
{ "type": "unsubscribe_market", "market": "sol" }
```

The user is read from the session cookie when the connection opens.

**Server → Client messages** (`account` means that user's orders, fills or balances changed)**:**

```json
{ "type": "orderbook", "market": "sol", "data": { "bids": [], "asks": [], "lastTradedPrice": 100 } }
{ "type": "trade", "market": "sol", "data": { "price": 100, "qty": 1, "side": "buy", "ts": 0 } }
{ "type": "ticker", "market": "sol", "data": { "lastPrice": 100, "change24h": 1.5, "high24h": 102, "low24h": 98, "volume24h": 5000 } }
{ "type": "account" }
```

---

## 📈 Roadmap

### In Progress
- [x] JWT Authentication
- [x] In-memory matching engine
- [x] Limit and market orders
- [x] Self-trade prevention
- [x] BullMQ async DB writes
- [x] Redis AOF crash safety
- [x] OHLCV candle generation
- [x] WebSocket real-time updates
- [x] Rate limiting
- [x] Fee system (maker/taker)
- [ ] Email notifications (welcome, fill, reset)
- [x] Payment gateway integration (test mode)
- [x] Trading UI (React frontend)
- [x] Market simulation

### Planned
- [ ] Stop loss / take profit orders
- [ ] Portfolio dashboard
- [ ] Admin dashboard
- [ ] Docker Compose setup
- [ ] CI/CD pipeline
- [ ] Monitoring and logging
- [ ] Margin trading
- [ ] Mobile app

---

## 📄 License

MIT License
# Setup

How to run CEX Trade on your own computer. Everything runs locally, and no real money is involved.

## What you need

- [Node.js](https://nodejs.org) 22.12 or newer (not 23)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), open and running
- Git

The commands below are for macOS, Linux, or Git Bash on Windows.

## 1. Get the code

```bash
git clone https://github.com/Umang-Khemka/cex-exchange.git
cd cex-exchange
```

## 2. Start the database and Redis

```bash
docker run -d --name cex-postgres -p 127.0.0.1:5432:5432 -e POSTGRES_USER=cex -e POSTGRES_PASSWORD=cex -e POSTGRES_DB=cex -v cex-postgres-data:/var/lib/postgresql postgres:18.3
docker run -d --name cex-redis -p 127.0.0.1:6379:6379 -v cex-redis-data:/data redis:alpine redis-server --appendonly yes
```

You only do this once. After restarting your computer, use `docker start cex-postgres cex-redis`.

To use a hosted Postgres such as Supabase instead, skip the first command and put its addresses in the next step.

## 3. Create the settings file

Create a file named `.env` inside `backend`:

```bash
DATABASE_URL="postgresql://cex:cex@localhost:5432/cex"
DIRECT_URL="postgresql://cex:cex@localhost:5432/cex"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="replace-this-with-a-long-random-text"
```

For `JWT_SECRET`, paste the output of `openssl rand -hex 32`.

Never commit this file. Git already ignores it.

### Optional settings

| Name | What it does |
|------|--------------|
| `PORT` | Backend port. Default `3000`. If you change it, change `frontend/vite.config.ts` too. |
| `SIMULATE_MARKET` | `on` starts the market simulation. `npm run dev:sim` sets it for you. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Turn on deposits. See [Test payments](#test-payments). |
| `WEBHOOK_SECRET` | Checks payment messages sent by Razorpay. Needs a public address, so it isn't needed locally. |
| `TEST_FUNDS_EMAIL` | The one account that can add free test funds. Default `umang@example.com`. |

## 4. Prepare the backend

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

This creates the tables, the SOL, BTC and AXIS markets, and a test account.

## 5. Start the app

Use two terminals and keep both open.

**Terminal 1, in `backend`:**

```bash
npm run dev:sim
```

Wait for `🤖 Market simulation is on`. Use `npm run dev` instead for a market with no bots.

**Terminal 2, in `frontend`:**

```bash
npm install
npm run dev
```

Open http://localhost:5173 and log in with the test account, or create your own:

- Email: `umang@example.com`
- Password: `test123`

To stop, press `Ctrl + C` in each terminal.

## Market simulation

Two bots keep the order book full and trade every few seconds, so you can trade without a second person.

- Prices are invented. The chart says so.
- Markets with little history get made-up past candles. These stay in the database after you turn the simulation off, and can't be separated from real ones. Back up first if you care about your history:

  ```bash
  docker exec cex-postgres pg_dump -U cex cex > cex-backup.sql
  ```

- To turn it off, stop the backend and start it with `npm run dev`. The bots' waiting orders are cancelled.

## Test payments

1. Create a [Razorpay](https://razorpay.com) account and switch its dashboard to **Test mode**.
2. Create an API key. A test key starts with `rzp_test_`.
3. Add it to `backend/.env` and restart the backend:

   ```bash
   RAZORPAY_KEY_ID="rzp_test_..."
   RAZORPAY_KEY_SECRET="..."
   ```

The backend refuses to start with a live key unless `NODE_ENV=production`.

## Checks

```bash
# in backend
npm test
npx tsc --noEmit

# in frontend
npm run lint
npm run build
```

## If something goes wrong

| Problem | Fix |
|---------|-----|
| The page opens but shows no markets | Check that the backend is running, and that you ran `npm run db:seed`. |
| `ECONNREFUSED` on port 5432 or 6379 | Start Docker Desktop, then run `docker start cex-postgres cex-redis`. |
| `EADDRINUSE` on port 3000 | Another backend is already running. Stop it first. |
| `port is already allocated` | Another program uses 5432 or 6379. Stop it, or change the number before the second `:` in the Docker command and in `.env`. |
| Prisma client not found | Run `npx prisma generate` in `backend`. |
| Too many login attempts | Wait 15 minutes, or restart the backend. |
| The order book is empty | The simulation is off. Start the backend with `npm run dev:sim`. |
| `dev:sim` fails in Windows Command Prompt | Add `SIMULATE_MARKET="on"` to `backend/.env` and run `npm run dev`. |

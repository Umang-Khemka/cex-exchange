import rateLimit from "express-rate-limit";

// all routes — 1000 requests per 15 min (one terminal page load is ~8 requests)
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      1000,
  message:  { message: "Too many requests, please try again later" },
  standardHeaders: true,
  legacyHeaders:   false,
});

// auth routes — 10 attempts per 15 min
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      10,
  message:  { message: "Too many auth attempts, please try again later" },
  standardHeaders: true,
  legacyHeaders:   false,
});

// order placement — 10 orders per second
export const orderLimiter = rateLimit({
  windowMs: 1000,
  max:      10,
  message:  { message: "Order rate limit exceeded, slow down" },
  standardHeaders: true,
  legacyHeaders:   false,
});

// starting a deposit — 20 per hour
export const depositLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max:      20,
  message:  { message: "Too many deposit attempts, try again later" },
  standardHeaders: true,
  legacyHeaders:   false,
});
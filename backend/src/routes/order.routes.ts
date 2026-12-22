import { Router } from "express";
import { placeOrder, cancelOrder, getOrders, getFills, getBalance, getPositions, deposit } from "../controllers/order.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { orderLimiter } from "../middlewares/rateLimiter.js";

const router = Router();
router.use(authenticate); // all order routes are protected

// only trading actions are limited — reading balances must not use up the allowance
router.post  ("/",        orderLimiter, placeOrder);
router.delete("/:id",     orderLimiter, cancelOrder);
router.get   ("/",        getOrders);
router.get   ("/fills",   getFills);
router.get   ("/balance", getBalance);
router.get   ("/positions", getPositions);
router.post  ("/deposit", deposit);

export default router;
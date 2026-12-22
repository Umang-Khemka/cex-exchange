import { Router } from "express";
import {
  checkPayment, createOrder, getConfig, getPaymentHistory, verifyPayment, webhook,
} from "../controllers/payment.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { depositLimiter } from "../middlewares/rateLimiter.js";

const router = Router();

router.post("/webhook", webhook); // called by Razorpay, checked by signature

router.use(authenticate);

router.get ("/config",          getConfig);
router.get ("/history",         getPaymentHistory);
router.post("/create-order",    depositLimiter, createOrder);
router.post("/verify",          verifyPayment);
router.post("/:orderId/check",  checkPayment);

export default router;

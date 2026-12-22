import Razorpay from "razorpay";

const keyId     = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

// Live keys charge real money, so they are only accepted in production.
if (keyId?.startsWith("rzp_live_") && process.env.NODE_ENV !== "production") {
  throw new Error("RAZORPAY_KEY_ID is a live key. Use a rzp_test_ key outside production.");
}

/** Null when no keys are set. The rest of the app works without payments. */
export const razorpay =
  keyId && keySecret
    ? { client: new Razorpay({ key_id: keyId, key_secret: keySecret }), keyId, keySecret }
    : null;

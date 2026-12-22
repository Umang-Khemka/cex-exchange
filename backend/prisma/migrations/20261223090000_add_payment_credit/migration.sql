-- The amount to credit, fixed when the deposit starts.
ALTER TABLE "Payment" ADD COLUMN "credit" DECIMAL(20,8);

-- Earlier deposits all used the fixed rate of 85 INR per USD.
UPDATE "Payment" SET "credit" = FLOOR("amount" * 100 / 85) / 100;

ALTER TABLE "Payment" ALTER COLUMN "credit" SET NOT NULL;

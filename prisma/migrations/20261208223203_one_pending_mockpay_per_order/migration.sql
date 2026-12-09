CREATE UNIQUE INDEX "payments_one_pending_mockpay_per_order_idx"
ON "payments" ("orderId")
WHERE "provider" = 'MOCKPAY'
  AND "status" = 'PENDING';

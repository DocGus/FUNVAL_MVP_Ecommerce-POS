CREATE UNIQUE INDEX "cash_registers_one_open_idx"
ON "cash_registers" ((true))
WHERE "closedAt" IS NULL;
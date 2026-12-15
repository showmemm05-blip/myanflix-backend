-- Do not merge or delete money rows. Existing collisions stop the entire
-- migration so staff can reconcile them before retrying.
BEGIN;
-- No second hold for the same pending destination and amount, even when
-- independent clients generated different request IDs. Formatting is cosmetic.
CREATE UNIQUE INDEX "withdrawals_pending_destination_amount_key"
ON "withdrawals" ("userId", lower(btrim("accountType")),
                  regexp_replace(lower("accountNumber"), '[[:space:]-]', '', 'g'),
                  lower(btrim(coalesce("bankName", ''))), amount)
WHERE status = 'PENDING';

-- A phone's delivery key is not the bank's transaction identity. Keep six
-- digit suffixes out of the full-ID index: unrelated transfers can share one.
CREATE UNIQUE INDEX "bank_transactions_full_code_key"
ON bank_transactions ("paymentAccountId", direction, upper("txCode"))
WHERE length("txCode") > 6;

ALTER TABLE payment_account_transactions ADD COLUMN "manualRequestKey" UUID;
CREATE UNIQUE INDEX "payment_account_transactions_manualRequestKey_key"
ON payment_account_transactions ("manualRequestKey");
-- These keys are validated UUIDs stored as text. Keep legacy uppercase
-- receipts replayable with their lowercase spelling.
UPDATE lottery_purchases SET "idempotencyKey" = lower("idempotencyKey")
WHERE "idempotencyKey" <> lower("idempotencyKey");
UPDATE lucky_purchases SET "requestKey" = lower("requestKey")
WHERE "requestKey" <> lower("requestKey");
UPDATE wallet_adjustments SET "idempotencyKey" = lower("idempotencyKey")
WHERE "idempotencyKey" <> lower("idempotencyKey");
COMMIT;

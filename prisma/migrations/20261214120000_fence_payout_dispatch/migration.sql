BEGIN;

-- Earlier monitors could confirm a payment before reporting CHECKING/BLOCKED,
-- or replace a READY attempt with a QUEUED retry. None proves non-payment.
-- Keep the attempt ID, account and original bank time window for reconciliation.
UPDATE "withdrawal_payout_preparations" p
SET state = 'DISPATCH_AUTHORIZED',
    reason = 'Legacy payout needs bank reconciliation before another transfer.'
FROM withdrawals w
WHERE p."withdrawalId" = w.id
  AND w.status IN ('PENDING', 'APPROVED')
  AND p.state IN ('QUEUED', 'CHECKING', 'BLOCKED', 'READY');

-- A legacy receipt without a bank timestamp was saved but could not approve.
-- Keep both the screenshot and transaction ID for completion of the same proof.
UPDATE "withdrawal_payout_preparations" p
SET state = 'DISPATCH_AUTHORIZED',
    reason = 'The original bank receipt needs its verified transaction time.'
FROM withdrawals w
WHERE p."withdrawalId" = w.id AND w.status = 'PENDING'
  AND p.state = 'RECEIPT_SAVED' AND p."receiptOccurredAt" IS NULL;

-- These are full KBZPay transaction IDs, not the six-digit display suffix.
-- Stop the upgrade for human reconciliation if historic records conflict.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "withdrawal_payout_preparations"
             WHERE "receiptTxCode" IS NOT NULL GROUP BY "receiptTxCode" HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Duplicate bank payout receipt IDs require reconciliation before this upgrade.';
  END IF;
END $$;
CREATE UNIQUE INDEX "withdrawal_payout_preparations_receiptTxCode_key"
  ON "withdrawal_payout_preparations" ("receiptTxCode");

-- The original inline PostgreSQL foreign key has this automatically assigned
-- name. Removing an account must not erase the only record of a dispatched payment.
ALTER TABLE "withdrawal_payout_preparations"
    DROP CONSTRAINT "withdrawal_payout_preparations_paymentAccountId_fkey",
    ADD CONSTRAINT "withdrawal_payout_preparations_paymentAccountId_fkey"
      FOREIGN KEY ("paymentAccountId") REFERENCES "payment_accounts" ("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;

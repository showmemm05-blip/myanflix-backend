-- Run on the target before 20261215090000_money_race_guards.
-- Counts only. Each result must be zero. Resolve collisions from original
-- evidence before migration. Never discard or auto-merge a ledger row.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY;
SELECT 'pending withdrawal destinations' AS check_name, count(*) AS conflicting_groups
FROM (
  SELECT 1 FROM withdrawals WHERE status = 'PENDING'
  GROUP BY "userId", lower(btrim("accountType")),
           regexp_replace(lower("accountNumber"), '[[:space:]-]', '', 'g'),
           lower(btrim(coalesce("bankName", ''))), amount
  HAVING count(*) > 1
) w
UNION ALL
SELECT 'full bank references', count(*) FROM (
  SELECT 1 FROM bank_transactions WHERE length("txCode") > 6
  GROUP BY "paymentAccountId", direction, upper("txCode") HAVING count(*) > 1
) b
UNION ALL
SELECT 'Thai checkout UUIDs', count(*) FROM (
  SELECT 1 FROM lottery_purchases
  GROUP BY "userId", lower("idempotencyKey") HAVING count(*) > 1
) t
UNION ALL
SELECT 'Lucky Draw checkout UUIDs', count(*) FROM (
  SELECT 1 FROM lucky_purchases
  GROUP BY "campaignId", "userId", lower("requestKey") HAVING count(*) > 1
) l
UNION ALL
SELECT 'wallet adjustment UUIDs', count(*) FROM (
  SELECT 1 FROM wallet_adjustments
  GROUP BY lower("idempotencyKey") HAVING count(*) > 1
) a;
COMMIT;

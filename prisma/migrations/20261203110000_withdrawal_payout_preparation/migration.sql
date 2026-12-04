CREATE TABLE "withdrawal_payout_preparations" (
    "withdrawalId" TEXT PRIMARY KEY REFERENCES "withdrawals"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "paymentAccountId" TEXT NOT NULL REFERENCES "payment_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "notes" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "reason" TEXT,
    "attemptId" TEXT NOT NULL UNIQUE,
    "receiptTxCode" TEXT,
    "receiptKey" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX "withdrawal_payout_preparations_paymentAccountId_state_updatedAt_idx"
    ON "withdrawal_payout_preparations"("paymentAccountId", "state", "updatedAt");
CREATE UNIQUE INDEX "withdrawal_payout_preparations_paymentAccountId_receiptTxCode_key"
    ON "withdrawal_payout_preparations"("paymentAccountId", "receiptTxCode");

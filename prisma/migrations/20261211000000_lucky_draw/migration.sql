-- CreateTable
CREATE TABLE "lucky_campaigns" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "pictureUrl" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "price" INTEGER NOT NULL,
    "first" INTEGER NOT NULL,
    "last" INTEGER NOT NULL,
    "sold" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT NOT NULL,
    "closedAt" TIMESTAMP(3),
    "poolHash" TEXT,
    "beaconRound" INTEGER,
    "randomness" TEXT,
    "winningNumber" INTEGER,
    "drawnAt" TIMESTAMP(3),
    "drawnBy" TEXT,

    CONSTRAINT "lucky_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lucky_purchases" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "requestKey" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lucky_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lucky_tickets" (
    "campaignId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "purchaseId" TEXT NOT NULL,

    CONSTRAINT "lucky_tickets_pkey" PRIMARY KEY ("campaignId","number")
);

-- CreateIndex
CREATE INDEX "lucky_campaigns_closedAt_endsAt_idx" ON "lucky_campaigns"("closedAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "lucky_purchases_transactionId_key" ON "lucky_purchases"("transactionId");

-- CreateIndex
CREATE INDEX "lucky_purchases_userId_campaignId_idx" ON "lucky_purchases"("userId", "campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "lucky_purchases_id_campaignId_key" ON "lucky_purchases"("id", "campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "lucky_purchases_campaignId_userId_requestKey_key" ON "lucky_purchases"("campaignId", "userId", "requestKey");

-- CreateIndex
CREATE INDEX "lucky_tickets_purchaseId_campaignId_idx" ON "lucky_tickets"("purchaseId", "campaignId");

-- AddForeignKey
ALTER TABLE "lucky_purchases" ADD CONSTRAINT "lucky_purchases_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "lucky_campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lucky_purchases" ADD CONSTRAINT "lucky_purchases_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lucky_purchases" ADD CONSTRAINT "lucky_purchases_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lucky_tickets" ADD CONSTRAINT "lucky_tickets_purchaseId_campaignId_fkey" FOREIGN KEY ("purchaseId", "campaignId") REFERENCES "lucky_purchases"("id", "campaignId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "lucky_campaigns"
  ADD CHECK ("endsAt" > "startsAt" AND "price" > 0),
  ADD CHECK ("first" >= 0 AND "last" BETWEEN "first" AND "first" + 9999),
  ADD CHECK ("sold" BETWEEN 0 AND "last" - "first" + 1);

ALTER TABLE refresh_tokens ADD COLUMN "familyId" TEXT;
UPDATE refresh_tokens SET "familyId" = id;
CREATE INDEX "refresh_tokens_userId_familyId_revoked_idx" ON refresh_tokens ("userId", "familyId", revoked);

-- Keep existing downloads. Only newly pending slots receive an abandonment deadline.
ALTER TABLE offline_downloads ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "pendingUntil" TIMESTAMP(3);
CREATE INDEX "offline_downloads_pendingUntil_idx" ON offline_downloads ("pendingUntil");

CREATE TABLE offline_package_jobs (
  key TEXT PRIMARY KEY,
  input JSONB NOT NULL,
  state TEXT NOT NULL DEFAULT 'queued',
  progress JSONB,
  token TEXT,
  "leaseUntil" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "offline_package_jobs_state_createdAt_idx" ON offline_package_jobs (state,"createdAt");
CREATE INDEX "offline_package_jobs_state_lastUsedAt_idx" ON offline_package_jobs (state,"lastUsedAt");

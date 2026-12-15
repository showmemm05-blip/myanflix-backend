-- Short, committed claims for long-running filesystem and object-store work.
-- An abandoned claim requires checking the actual upload before release.
CREATE TABLE upload_operation_claims (
  resource TEXT PRIMARY KEY,
  token UUID NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

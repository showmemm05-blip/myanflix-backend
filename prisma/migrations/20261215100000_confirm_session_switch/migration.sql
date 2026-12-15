BEGIN;
ALTER TABLE "refresh_tokens" ADD COLUMN "platform" "ClientPlatform";
CREATE TABLE "session_switches" (
    "tokenHash" TEXT PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "target" "ClientPlatform" NOT NULL,
    "sessionVersion" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "session_switches_userId_idx" ON "session_switches" ("userId");
CREATE INDEX "session_switches_expiresAt_idx" ON "session_switches" ("expiresAt");
COMMIT;

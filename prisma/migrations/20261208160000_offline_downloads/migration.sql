CREATE TABLE "offline_downloads" (
  "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "movieId" TEXT NOT NULL REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "deviceId" TEXT NOT NULL,
  PRIMARY KEY ("userId","movieId","deviceId")
);
CREATE INDEX "offline_downloads_movieId_idx" ON "offline_downloads"("movieId");

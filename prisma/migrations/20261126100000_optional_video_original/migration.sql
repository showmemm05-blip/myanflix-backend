ALTER TABLE "videos"
  ALTER COLUMN "originalFilename" DROP NOT NULL,
  ALTER COLUMN "originalPath" DROP NOT NULL;

ALTER TABLE "movies" ALTER COLUMN "accessType" SET DEFAULT 'FREE';

UPDATE "movies"
SET "accessType" = 'FREE'
WHERE "seriesId" IS NULL AND "accessType" <> 'FREE';

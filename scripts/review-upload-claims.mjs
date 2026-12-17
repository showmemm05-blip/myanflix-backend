// Run via scripts/review-upload-claims.sh in the backend image. Default is
// read-only. A release requires a previous inspection and stopped writers.
import { createHash } from 'node:crypto';
import pg from 'pg';
import {
  S3Client,
  HeadObjectCommand,
  ListMultipartUploadsCommand,
} from '@aws-sdk/client-s3';

const env = process.env;
const db = new pg.Client({
  connectionString: env.DATABASE_URL,
  statement_timeout: 10000,
});
const store = new S3Client({
  endpoint: env.MINIO_ENDPOINT,
  forcePathStyle: true,
  region: 'us-east-1',
  credentials: {
    accessKeyId: env.MINIO_ACCESS_KEY,
    secretAccessKey: env.MINIO_SECRET_KEY,
  },
  maxAttempts: 2,
});
const Bucket = env.MINIO_BUCKET || 'movies';
const send = (cmd) =>
  store.send(cmd, { abortSignal: AbortSignal.timeout(15000) });

async function evidence(resource) {
  const index = resource.indexOf(':');
  const kind = resource.slice(0, index);
  const id = resource.slice(index + 1);
  if (index < 1 || !id) return null;
  let key, expected;
  if (kind === 'multipart') {
    const {
      rows: [row],
    } = await db.query(
      'SELECT status, "fileSize" FROM multipart_upload_sessions WHERE "objectKey"=$1 ORDER BY "createdAt" DESC LIMIT 1',
      [id],
    );
    if (row?.status !== 'COMPLETED') return null;
    key = id;
    expected = Number(row.fileSize);
  } else if (kind === 'chunk' || kind === 'movie') {
    let movie = id;
    if (kind === 'chunk') {
      const {
        rows: [row],
      } = await db.query(
        'SELECT status, "movieId" FROM upload_sessions WHERE id=$1',
        [id],
      );
      if (row?.status !== 'COMPLETED') return null;
      movie = row.movieId;
    }
    const {
      rows: [video],
    } = await db.query(
      `SELECT status,"hlsMasterPath" FROM videos WHERE "movieId"=$1 ORDER BY "createdAt" DESC LIMIT 1`,
      [movie],
    );
    if (video?.status !== 'READY' || !video.hlsMasterPath) return null;
    const { rowCount } = await db.query(
      `SELECT id FROM upload_sessions WHERE "movieId"=$1 AND status='IN_PROGRESS'
       UNION ALL SELECT id FROM multipart_upload_sessions WHERE "resourceId"=$1 AND status='IN_PROGRESS' LIMIT 1`,
      [movie],
    );
    if (rowCount) return null;
    key = video.hlsMasterPath;
  } else return null;
  const inflight = await send(
    new ListMultipartUploadsCommand({ Bucket, Prefix: key, MaxUploads: 1 }),
  );
  if (inflight.Uploads?.length || inflight.IsTruncated) return null;
  const head = await send(new HeadObjectCommand({ Bucket, Key: key }));
  if (
    !head.ContentLength ||
    !head.ETag ||
    (expected !== undefined && expected !== head.ContentLength)
  )
    return null;
  return [key, head.ETag, head.ContentLength];
}

async function main() {
  const [, , flag, supplied] = process.argv;
  if (flag && (flag !== '--release' || !/^[a-f0-9]{64}$/.test(supplied ?? '')))
    throw Error();
  await db.connect();
  const { rows } = await db.query(
    `SELECT resource,token,"startedAt" FROM upload_operation_claims WHERE "startedAt"<CURRENT_TIMESTAMP-interval '2 hours'`,
  );
  let released = false;
  for (const claim of rows) {
    const proof = await evidence(claim.resource).catch(() => null);
    const digest =
      proof &&
      createHash('sha256')
        .update(JSON.stringify([claim, proof]))
        .digest('hex');
    if (!flag)
      console.log(
        claim.resource,
        claim.startedAt,
        digest || 'Unresolved. Keep locked.',
      );
    if (flag && digest && digest === supplied) {
      const result = await db.query(
        'DELETE FROM upload_operation_claims WHERE resource=$1 AND token=$2 AND "startedAt"=$3',
        [claim.resource, claim.token, claim.startedAt],
      );
      released = result.rowCount === 1;
    }
  }
  if (flag && !released) throw Error();
  console.log(
    flag
      ? 'Released the verified claim.'
      : rows.length + ' aged claims. No changes made.',
  );
}

try {
  await main();
} catch {
  console.error(
    'Recovery refused. Inspect the current database claim, upload state and media before retrying.',
  );
  process.exitCode = 1;
} finally {
  store.destroy();
  await db.end();
}

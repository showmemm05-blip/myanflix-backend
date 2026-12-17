#!/usr/bin/env bash
# On-demand, read-only check for the Compose deployment. Keep customer
# identifiers, object names, cookies and signed URLs out of monitoring logs.
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose exec -T backend node - <<'NODE'
const { S3Client, HeadBucketCommand } = require('@aws-sdk/client-s3');
const env = process.env;
const store = new S3Client({
  endpoint: env.MINIO_ENDPOINT,
  region: 'us-east-1',
  forcePathStyle: true,
  credentials: { accessKeyId: env.MINIO_ACCESS_KEY, secretAccessKey: env.MINIO_SECRET_KEY },
  maxAttempts: 1,
});
const probe = async (name, check) => {
  try {
    await check(AbortSignal.timeout(6000));
    console.log(name, 'OK');
  } catch {
    console.error(name, 'unavailable');
    process.exitCode = 1;
  }
};
Promise.all([
  probe('API', async signal => {
    const response = await fetch('http://127.0.0.1:3001/api/health', { signal });
    if (!response.ok || !(await response.json()).data?.db) throw Error();
  }),
  probe('Storage', signal => store.send(
    new HeadBucketCommand({ Bucket: env.MINIO_BUCKET || 'movies' }), { abortSignal: signal }
  )),
  probe('Cache', async signal => {
    const response = await fetch(new URL('/', env.STREAM_INTERNAL_BASE_URL), { method: 'HEAD', signal });
    if (response.status !== 403) throw Error();
  }),
]).finally(() => store.destroy());
NODE

docker compose exec -T postgres sh -c 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
BEGIN READ ONLY;
SET LOCAL statement_timeout = '5s';
SELECT count(*) FILTER (WHERE state='queued') AS queued,
       count(*) FILTER (WHERE state='running') AS running,
       count(*) FILTER (WHERE state='failed') AS failed,
       count(*) FILTER (WHERE state IN ('running','deleting') AND "leaseUntil" < now()) AS expired_leases,
       (SELECT count(*) FROM offline_downloads WHERE "pendingUntil" < now()) AS expired_slots,
       (SELECT count(*) FROM upload_operation_claims WHERE "startedAt" < now() - interval '2 hours') AS aged_upload_locks
FROM offline_package_jobs;
COMMIT;
SQL

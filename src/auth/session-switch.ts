import { HttpStatus, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import {
  ClientPlatform,
  type Prisma,
  type User,
} from '../generated/prisma/client';
import { requestClientContext } from '../common/storage/request-host.context';
import { CodedHttpException } from '../common/errors/coded-http.exception';

const lifetimeMs = 120_000;
type LockedCustomer = Pick<
  User,
  | 'id'
  | 'username'
  | 'role'
  | 'appRoleId'
  | 'status'
  | 'sessionsRevokedAt'
  | 'lastPlatform'
>;

export function switchDigest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function stale() {
  return new CodedHttpException(
    HttpStatus.CONFLICT,
    'SESSION_SWITCH_EXPIRED',
    'This sign-in is no longer valid. Please sign in again.',
  );
}

// The account lock must precede both the live-session check and any token
// writes. A refresh takes FOR SHARE on the same account before rotating.
async function lockCustomer(tx: Prisma.TransactionClient, id: string) {
  const [user] = await tx.$queryRaw<LockedCustomer[]>`
    SELECT id, username, role, "appRoleId", status, "sessionsRevokedAt", "lastPlatform"
    FROM users WHERE id = ${id} FOR UPDATE`;
  if (!user || user.role !== 'USER' || user.status !== 'ACTIVE') {
    throw new UnauthorizedException('This account is no longer active');
  }
  return user;
}

export async function stageSwitch(tx: Prisma.TransactionClient, id: string) {
  const account = await lockCustomer(tx, id);
  const active = await tx.refreshToken.findMany({
    where: { userId: id, revoked: false, expiresAt: { gt: new Date() } },
    select: { platform: true },
    take: 2,
  });
  if (!active.length) return null;

  // Pre-migration rows have no platform. Never claim to know which device
  // is signed in when several legacy sessions are present.
  const currentPlatform =
    active.length === 1
      ? (active[0].platform ?? account.lastPlatform ?? ClientPlatform.UNKNOWN)
      : ClientPlatform.UNKNOWN;
  const switchToken = randomBytes(32).toString('base64url');
  await tx.sessionSwitch.create({
    data: {
      tokenHash: switchDigest(switchToken),
      userId: id,
      target: requestClientContext().platform,
      sessionVersion: account.sessionsRevokedAt,
      expiresAt: new Date(Date.now() + lifetimeMs),
    },
  });
  return { currentPlatform, switchToken };
}

export async function consumeSwitch(
  tx: Prisma.TransactionClient,
  value: string,
) {
  const tokenHash = switchDigest(value);
  const pending = await tx.sessionSwitch.findUnique({ where: { tokenHash } });
  if (!pending || pending.target !== requestClientContext().platform)
    throw stale();
  const user = await lockCustomer(tx, pending.userId);
  // The cutoff survives token refresh, but changes on a new sign-in,
  // password reset or account revocation. Never replace a newer session.
  if (user.sessionsRevokedAt?.getTime() !== pending.sessionVersion?.getTime())
    throw stale();
  const claimed = await tx.sessionSwitch.deleteMany({
    where: { tokenHash, expiresAt: { gt: new Date() } },
  });
  if (claimed.count !== 1) throw stale();
  return user;
}

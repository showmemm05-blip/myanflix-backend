import { lockAccountStatus } from '../users/account-status-lock';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role, TransactionType } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { runWalletRequest } from '../wallet/wallet-request';
import { WalletService } from '../wallet/wallet.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AuditService } from '../audit/audit.service';
import { subscriptionPlanSnapshot } from '../audit/audit-snapshots';
import { decimalToNumber } from '../common/utils/decimal.util';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import type { CreatePlanDto } from './dto/create-plan.dto';
import type { UpdatePlanDto } from './dto/update-plan.dto';

/** Applied when a plan is created without an explicit durationDays (API back-compat). */
const DEFAULT_PLAN_DURATION_DAYS = 30;

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly audit: AuditService,
  ) {}

  /**
   * Staff see every plan, active or disabled — a disabled plan still needs
   * to be visible somewhere for an admin to re-enable it. Regular users only
   * ever see what they could actually subscribe to right now.
   */
  async findAllPlans(viewerRole: Role) {
    const plans = await this.prisma.subscriptionPlan.findMany({
      where: viewerRole === Role.USER ? { isActive: true } : undefined,
      orderBy: { createdAt: 'asc' },
    });
    return plans.map((p) => ({ ...p, price: decimalToNumber(p.price) }));
  }

  /**
   * Plan writes and their audit rows commit together or not at all (L-38):
   * a price change that could not be logged is not saved.
   */
  async createPlan(dto: CreatePlanDto, actor: AuthenticatedUser) {
    const plan = await this.prisma.$transaction(async (tx) => {
      const created = await tx.subscriptionPlan.create({
        data: {
          ...dto,
          durationDays: dto.durationDays ?? DEFAULT_PLAN_DURATION_DAYS,
        },
      });
      await this.audit.record({
        action: 'subscription_plan.create',
        actor,
        target: {
          type: 'subscription_plan',
          id: created.id,
          label: created.name,
        },
        after: subscriptionPlanSnapshot(created),
        tx,
      });
      return created;
    });
    return { ...plan, price: decimalToNumber(plan.price) };
  }

  async updatePlan(id: string, dto: UpdatePlanDto, actor: AuthenticatedUser) {
    // Full pre-read (not just an existence check) so the audit row can diff
    // the old price/duration against the new ones.
    const before = await this.prisma.subscriptionPlan.findUnique({
      where: { id },
    });
    if (!before) throw new NotFoundException('Subscription plan not found');

    const plan = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.subscriptionPlan.update({
        where: { id },
        data: dto,
      });
      await this.audit.record({
        action: 'subscription_plan.update',
        actor,
        target: { type: 'subscription_plan', id, label: updated.name },
        before: subscriptionPlanSnapshot(before),
        after: subscriptionPlanSnapshot(updated),
        tx,
      });
      return updated;
    });
    return { ...plan, price: decimalToNumber(plan.price) };
  }

  /** The caller's current subscription state, derived from their latest non-expired row. */
  async getMyStatus(userId: string) {
    const active = await this.prisma.userSubscription.findFirst({
      where: { userId, expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: 'desc' },
      include: { plan: true },
    });
    return {
      isActive: Boolean(active),
      expiresAt: active?.expiresAt ?? null,
      planId: active?.planId ?? null,
      planName: active?.plan.name ?? null,
      durationDays: active?.plan.durationDays ?? null,
    };
  }

  /**
   * Debits the wallet, then either extends the caller's current active
   * subscription (renewing early never wastes remaining days — the new
   * period starts from the existing expiry, not from now) or starts a fresh
   * plan.durationDays-day period. Wallet debit + subscription row +
   * ledger transaction happen atomically, mirroring the old purchase flow.
   */
  async subscribe(
    userId: string,
    planId: string,
    idempotencyKey?: string,
    requestUserId?: string,
    expectedExpiryMs?: number,
  ) {
    return runWalletRequest(
      this.prisma,
      userId,
      'subscription',
      { idempotencyKey, requestUserId },
      [planId],
      () => Promise.resolve(),
      async (tx) => {
        if ((await lockAccountStatus(tx, userId)) !== 'ACTIVE')
          throw new ConflictException('This account is no longer active.');
        // Serialize deactivation / price edits with taking the plan snapshot.
        await tx.$queryRaw`SELECT id FROM subscription_plans WHERE id = ${planId} FOR SHARE`;
        const plan = await tx.subscriptionPlan.findUnique({
          where: { id: planId },
        });
        if (!plan || !plan.isActive)
          throw new NotFoundException('Subscription plan not found');

        // The wallet as it stands after the debit. Nothing below touches the
        // wallet again, and this transaction holds its row lock from the
        // debit until commit, so this balance is the final one (bam-11: it
        // used to be read a second time at the end).
        const wallet = await this.walletService.debitWithinTransaction(
          tx,
          userId,
          plan.price.toNumber(),
        );

        const now = new Date();
        const current = await tx.userSubscription.findFirst({
          where: { userId, expiresAt: { gt: now } },
          orderBy: { expiresAt: 'desc' },
        });
        // Different devices generate independent UUIDs. Once the wallet row is
        // locked, only one request can extend the period the user reviewed.
        if (
          expectedExpiryMs !== undefined &&
          (current?.expiresAt.getTime() ?? 0) !== expectedExpiryMs
        ) {
          throw new ConflictException(
            'Your subscription changed. Review it before renewing.',
          );
        }
        const base = current ? current.expiresAt : now;
        const expiresAt = new Date(
          base.getTime() + plan.durationDays * 24 * 60 * 60 * 1000,
        );

        const subscription = await tx.userSubscription.create({
          data: { userId, planId, amount: plan.price, expiresAt },
        });
        await tx.transaction.create({
          data: {
            userId,
            type: TransactionType.SUBSCRIPTION,
            amount: plan.price,
            status: 'COMPLETED',
          },
        });
        return {
          response: {
            ...subscription,
            balanceAfter: decimalToNumber(wallet.balance),
          },
          afterCommit: () =>
            this.realtimeGateway.notifyUserBalanceUpdated(
              userId,
              decimalToNumber(wallet.balance),
            ),
        };
      },
    );
  }
}

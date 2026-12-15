import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { lockAccountStatus } from '../users/account-status-lock';
import { Cron, CronExpression } from '@nestjs/schedule';
import { type LuckyCampaign, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { MinioService } from '../common/storage/minio.service';
import { BuyLuckyDto, CreateCampaignDto } from './lucky.dto';
import {
  chainHash,
  futureRound,
  poolDigest,
  roundTime,
  selectWinner,
  verifiedRandomness,
} from './lucky-proof';

const PAGE = 25;
type Tx = Prisma.TransactionClient;
export function campaignStatus(c: LuckyCampaign, now = new Date()) {
  if (c.drawnAt) return 'announced';
  if (c.closedAt || c.endsAt <= now || c.sold >= c.last - c.first + 1)
    return 'ended';
  return c.startsAt <= now ? 'active' : 'scheduled';
}

@Injectable()
export class LuckyService {
  constructor(
    private readonly db: PrismaService,
    private readonly wallet: WalletService,
    private readonly realtime: RealtimeGateway,
    private readonly images: MinioService,
  ) {}

  private view(c: LuckyCampaign) {
    // The public projection deliberately omits both staff identities.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { createdBy, drawnBy, ...fields } = c;
    return {
      ...fields,
      pictureUrl: this.images.imageUrl(c.pictureUrl),
      status: campaignStatus(c),
      beaconAt: c.beaconRound ? roundTime(c.beaconRound) : null,
    };
  }
  async create(dto: CreateCampaignDto, actor: string) {
    const id = dto.id.toLowerCase();
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    const pictureUrl = this.images.canonicalImageUrl(dto.pictureUrl);
    // Use the primary key itself as the admin's draft identifier.
    const campaign = await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('lucky-create'), hashtext(${id}))`;
      const existing = await tx.luckyCampaign.findUnique({ where: { id } });
      if (existing) {
        if (
          existing.createdBy !== actor ||
          existing.name !== dto.name ||
          existing.description !== dto.description ||
          existing.price !== dto.price ||
          existing.first !== dto.first ||
          existing.last !== dto.last ||
          existing.startsAt.getTime() !== startsAt.getTime() ||
          existing.endsAt.getTime() !== endsAt.getTime() ||
          existing.pictureUrl !== pictureUrl
        )
          throw new ConflictException(
            'A different campaign was already created for this draft.',
          );
        return existing;
      }
      if (endsAt <= startsAt || endsAt <= new Date())
        throw new BadRequestException(
          'Closing time must follow opening time and be in the future.',
        );
      if (dto.last < dto.first || dto.last - dto.first >= 10000)
        throw new BadRequestException('Choose a range of 1 to 10,000 numbers.');
      return tx.luckyCampaign.create({
        data: { ...dto, id, pictureUrl, startsAt, endsAt, createdBy: actor },
      });
    });
    return this.view(campaign);
  }
  async list(
    page: number,
    scope: 'active' | 'mine' | 'admin' | 'results',
    userId?: string,
  ) {
    const now = new Date();
    const where: Prisma.LuckyCampaignWhereInput =
      scope === 'mine'
        ? { purchases: { some: { userId } } }
        : scope === 'results'
          ? { closedAt: { not: null } }
          : scope === 'active'
            ? { startsAt: { lte: now }, endsAt: { gt: now }, closedAt: null }
            : {};
    const query = {
      where,
      orderBy: [{ startsAt: 'desc' as const }, { id: 'asc' as const }],
      skip: (page - 1) * PAGE,
      take: PAGE + 1,
    };
    if (scope === 'mine') {
      const rows = await this.db.luckyCampaign.findMany({
        ...query,
        include: {
          purchases: {
            where: { userId },
            select: { tickets: { select: { number: true } } },
          },
        },
      });
      return {
        items: rows.slice(0, PAGE).map((c) => ({
          ...this.view(c),
          owned: c.purchases
            .flatMap((p) => p.tickets.map((t) => t.number))
            .sort((a, b) => a - b),
        })),
        more: rows.length > PAGE,
        serverTime: now,
      };
    }
    if (scope === 'admin') {
      return this.db.$transaction(
        async (tx) => {
          const [rows, total] = await Promise.all([
            tx.luckyCampaign.findMany(query),
            tx.luckyCampaign.count({ where }),
          ]);
          const campaigns = rows.slice(0, PAGE);
          return {
            items: await this.adminCampaigns(tx, campaigns),
            more: rows.length > PAGE,
            total,
            serverTime: now,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      );
    }
    const rows = await this.db.luckyCampaign.findMany(query);
    return {
      items: rows.slice(0, PAGE).map((c) => this.view(c)),
      more: rows.length > PAGE,
      serverTime: now,
    };
  }
  private async adminCampaigns(tx: Tx, campaigns: LuckyCampaign[]) {
    const sales = campaigns.length
      ? await tx.$queryRaw<
          {
            campaignId: string;
            revenueKs: Prisma.Decimal;
            buyers: number;
          }[]
        >`
            SELECT p."campaignId", SUM(t.amount) AS "revenueKs",
                   COUNT(DISTINCT p."userId")::int AS buyers
            FROM lucky_purchases p
            JOIN transactions t ON t.id = p."transactionId"
            WHERE p."campaignId" IN (${Prisma.join(campaigns.map((c) => c.id))})
              AND t.status = 'COMPLETED'
            GROUP BY p."campaignId"
          `
      : [];
    const salesByCampaign = new Map(sales.map((row) => [row.campaignId, row]));
    const matches = campaigns.flatMap((c) =>
      c.winningNumber === null
        ? []
        : [{ campaignId: c.id, number: c.winningNumber }],
    );
    const winners = matches.length
      ? await tx.luckyTicket.findMany({
          where: { OR: matches },
          select: {
            campaignId: true,
            purchase: {
              select: {
                user: {
                  select: { id: true, username: true, displayName: true },
                },
              },
            },
          },
        })
      : [];
    const accounts = new Map(
      winners.map((ticket) => [ticket.campaignId, ticket.purchase.user]),
    );
    return campaigns.map((c) => {
      const stats = salesByCampaign.get(c.id);
      return {
        ...this.view(c),
        revenueKs: stats?.revenueKs.toNumber() ?? 0,
        buyers: stats?.buyers ?? 0,
        winner: accounts.get(c.id) ?? null,
      };
    });
  }
  async adminDetail(id: string) {
    return this.db.$transaction(
      async (tx) => {
        const row = await this.campaign(id, tx);
        const [campaign] = await this.adminCampaigns(tx, [row]);
        return { campaign, serverTime: new Date() };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
  private async campaign(id: string, tx: Tx = this.db) {
    const c = await tx.luckyCampaign.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Lucky draw not found.');
    return c;
  }
  private async locked(id: string, tx: Tx) {
    await tx.$queryRaw`SELECT id FROM lucky_campaigns WHERE id=${id} FOR UPDATE`;
    return this.campaign(id, tx);
  }
  private async numbers(id: string, tx: Tx = this.db) {
    const rows = await tx.luckyTicket.findMany({
      where: { campaignId: id },
      select: { number: true },
      orderBy: { number: 'asc' },
    });
    return rows.map((r) => r.number);
  }
  async detail(id: string, userId: string) {
    return this.db.$transaction(
      async (tx) => {
        const c = await this.campaign(id, tx);
        const owned = await tx.luckyTicket.findMany({
          where: { campaignId: id, purchase: { userId } },
          select: { number: true },
          orderBy: { number: 'asc' },
        });
        return {
          ...this.view(c),
          owned: owned.map((t) => t.number),
          numbers: await this.numbers(id, tx),
          chainHash,
          serverTime: new Date(),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async tickets(id: string, page: number, search = '') {
    const term = search.trim();
    const number = term.replace(/^#/, '');
    const filter: Prisma.LuckyTicketWhereInput = term
      ? {
          OR: [
            ...(/^\d{1,6}$/.test(number) ? [{ number: Number(number) }] : []),
            {
              purchase: {
                user: { username: { contains: term, mode: 'insensitive' } },
              },
            },
            {
              purchase: {
                user: { displayName: { contains: term, mode: 'insensitive' } },
              },
            },
          ],
        }
      : {};
    const where = { campaignId: id, ...filter };
    const [rows, total] = await Promise.all([
      this.db.luckyTicket.findMany({
        where,
        orderBy: { number: 'asc' },
        skip: (page - 1) * PAGE,
        take: PAGE + 1,
        select: {
          number: true,
          purchase: {
            select: {
              createdAt: true,
              user: { select: { id: true, username: true, displayName: true } },
            },
          },
        },
      }),
      this.db.luckyTicket.count({ where }),
    ]);
    return { items: rows.slice(0, PAGE), more: rows.length > PAGE, total };
  }
  private async seal(c: LuckyCampaign, tx: Tx) {
    if (c.closedAt) return c;
    const numbers = await this.numbers(c.id, tx);
    const now = new Date();
    return tx.luckyCampaign.update({
      where: { id: c.id },
      data: {
        closedAt: now,
        poolHash: poolDigest(numbers),
        beaconRound: numbers.length ? futureRound(now) : null,
      },
    });
  }
  @Cron(CronExpression.EVERY_MINUTE, { waitForCompletion: true })
  async closeDue() {
    const due = await this.db.luckyCampaign.findMany({
      where: { closedAt: null, endsAt: { lte: new Date() } },
      select: { id: true },
      take: 100,
      orderBy: { endsAt: 'asc' },
    });
    for (const { id } of due)
      await this.db.$transaction(async (tx) =>
        this.seal(await this.locked(id, tx), tx),
      );
  }
  async buy(id: string, userId: string, dto: BuyLuckyDto) {
    const requestKey = dto.requestKey.toLowerCase();
    const numbers = [...dto.numbers].sort((a, b) => a - b);
    const result = await this.db
      .$transaction(
        async (tx) => {
          const c = await this.locked(id, tx);
          const prior = await tx.luckyPurchase.findUnique({
            where: {
              campaignId_userId_requestKey: {
                campaignId: id,
                userId,
                requestKey,
              },
            },
            include: {
              tickets: { select: { number: true }, orderBy: { number: 'asc' } },
            },
          });
          if (prior) {
            if (
              JSON.stringify(numbers) !==
              JSON.stringify(prior.tickets.map((t) => t.number))
            )
              throw new ConflictException(
                'Purchase key already used for other numbers.',
              );
            return { id: prior.id, balance: null };
          }
          if (campaignStatus(c) !== 'active')
            throw new ConflictException('Ticket sales are closed.');
          if (numbers.some((n) => n < c.first || n > c.last))
            throw new BadRequestException(
              'Ticket number is outside this campaign.',
            );
          const taken = await tx.luckyTicket.findMany({
            where: { campaignId: id, number: { in: numbers } },
            select: { number: true },
          });
          if (taken.length)
            throw new ConflictException(
              'Already sold: ' + taken.map((t) => t.number).join(', '),
            );
          if ((await lockAccountStatus(tx, userId)) !== 'ACTIVE')
            throw new ConflictException('This account is no longer active.');
          const total = c.price * numbers.length;
          const wallet = await this.wallet.debitWithinTransaction(
            tx,
            userId,
            total,
          );
          // The conditional wallet update can wait on another checkout. Refuse
          // a late sale inside this transaction so the debit is rolled back.
          if (campaignStatus(c) !== 'active')
            throw new ConflictException('Ticket sales are closed.');
          const ledger = await tx.transaction.create({
            data: {
              type: 'LOTTERY_PURCHASE',
              userId,
              amount: total,
              status: 'COMPLETED',
            },
          });
          const receipt = await tx.luckyPurchase.create({
            data: {
              campaignId: id,
              userId,
              requestKey,
              transactionId: ledger.id,
            },
          });
          await tx.luckyTicket.createMany({
            data: numbers.map((number) => ({
              campaignId: id,
              number,
              purchaseId: receipt.id,
            })),
          });
          const updated = await tx.luckyCampaign.update({
            where: { id },
            data: { sold: { increment: numbers.length } },
          });
          if (updated.sold === c.last - c.first + 1)
            await this.seal(updated, tx);
          return { id: receipt.id, balance: wallet.balance.toNumber() };
        },
        { maxWait: 5000, timeout: 12000 },
      )
      .catch((error: unknown) => {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          ['P2024', 'P2028', 'P2034'].includes(error.code)
        ) {
          throw new ServiceUnavailableException(
            'Checkout is busy. Retry the same selection with the same request key.',
          );
        }
        throw error;
      });
    if (result.balance !== null) {
      this.realtime.notifyUserBalanceUpdated(userId, result.balance);
      this.realtime.notifyLuckyDrawChanged(id);
    }
    return { purchaseId: result.id, numbers };
  }
  async draw(id: string, actor: string) {
    const c = await this.db.$transaction(async (tx) => {
      const row = await this.locked(id, tx);
      if (row.drawnAt) return row;
      if (campaignStatus(row) !== 'ended' || !row.sold)
        throw new ConflictException(
          'A closed campaign with purchased tickets is required.',
        );
      return this.seal(row, tx);
    });
    if (c.drawnAt) return this.view(c);
    const round = c.beaconRound!;
    if (roundTime(round) > new Date())
      throw new ConflictException(
        'Ticket pool sealed. The public randomness round is due at ' +
          roundTime(round).toISOString(),
      );
    let randomness: string;
    try {
      randomness = await verifiedRandomness(round);
    } catch {
      throw new ServiceUnavailableException(
        'The signed randomness round is unavailable. Retry this same draw.',
      );
    }
    return this.db.$transaction(async (tx) => {
      const row = await this.locked(id, tx);
      if (row.drawnAt) return this.view(row);
      const numbers = await this.numbers(id, tx);
      if (poolDigest(numbers) !== row.poolHash)
        throw new ConflictException('Ticket pool verification failed.');
      const winningNumber = selectWinner(id, numbers, randomness);
      return this.view(
        await tx.luckyCampaign.update({
          where: { id },
          data: {
            winningNumber,
            randomness,
            drawnAt: new Date(),
            drawnBy: actor,
          },
        }),
      );
    });
  }
}

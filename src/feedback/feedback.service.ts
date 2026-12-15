import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { requestClientContext } from '../common/storage/request-host.context';
import type { CreateFeedbackDto } from './dto/create-feedback.dto';

/** Hard bounds on a feedback message, enforced here as well as in the DTO. */
export const FEEDBACK_MESSAGE_MIN = 5;
export const FEEDBACK_MESSAGE_MAX = 2000;

/**
 * How many submissions one account may make per rolling hour.
 *
 * Per USER rather than per IP: feedback is authenticated, so the account is
 * the real identity, and an IP limit would punish everyone behind one
 * household/office NAT for a single spammer.
 */
export const FEEDBACK_MAX_PER_HOUR = 5;
export const FEEDBACK_RATE_WINDOW_MS = 60 * 60 * 1000;

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Records one piece of user feedback, with the platform and IP of the
   * request that sent it.
   *
   * Rate-limited by counting the caller's own rows inside a rolling hour —
   * no in-memory counter, so the limit survives a restart and holds across
   * every instance. The count and the insert run in one transaction under a
   * per-user advisory lock, so simultaneous requests cannot all slip past
   * the check. Over the limit is a 429 with a message the client can show
   * verbatim.
   */
  async create(userId: string, dto: CreateFeedbackDto) {
    const message = (dto.message ?? '').trim();
    if (message.length < FEEDBACK_MESSAGE_MIN) {
      throw new BadRequestException(
        `Please write at least ${FEEDBACK_MESSAGE_MIN} characters`,
      );
    }
    if (message.length > FEEDBACK_MESSAGE_MAX) {
      throw new BadRequestException(
        `Feedback cannot be longer than ${FEEDBACK_MESSAGE_MAX} characters`,
      );
    }

    const { ip, platform } = requestClientContext();

    // Count and insert happen under one per-user advisory lock inside one
    // transaction, so parallel requests from the same account queue up and
    // the limit holds exactly. The lock is released on commit, and on the
    // rollback that a 429 thrown in here causes.
    const created = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('feedback.create'), hashtext(${userId}))`;

      // The posting quota alone allows two identical requests in the same
      // burst. Compare within the per-account transaction lock.
      const duplicate = await tx.feedback.findFirst({
        where: {
          userId,
          category: dto.category,
          message,
          createdAt: { gte: new Date(Date.now() - 10_000) },
        },
        select: { id: true },
      });
      if (duplicate)
        throw new ConflictException('This feedback was just submitted.');

      const windowStart = new Date(Date.now() - FEEDBACK_RATE_WINDOW_MS);
      const recentCount = await tx.feedback.count({
        where: { userId, createdAt: { gte: windowStart } },
      });
      if (recentCount >= FEEDBACK_MAX_PER_HOUR) {
        throw new HttpException(
          `You have reached the limit of ${FEEDBACK_MAX_PER_HOUR} feedback submissions per hour. Please try again later.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      return tx.feedback.create({
        data: {
          userId,
          category: dto.category,
          message,
          platform,
          ipAddress: ip,
        },
        select: {
          id: true,
          category: true,
          message: true,
          status: true,
          createdAt: true,
        },
      });
    });

    return created;
  }
}

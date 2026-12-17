import {
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsIn, IsUUID } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../common/storage/minio.service';
import { isHiddenFromViewers } from './videos.service';
import { OfflinePackageService } from './offline-package.service';

class DownloadRequest {
  @IsUUID() deviceId!: string;
  @IsIn(['360p', '480p', '720p', '1080p']) quality!: string;
}

@Controller('downloads')
export class DownloadsController {
  constructor(
    private readonly db: PrismaService,
    private readonly config: ConfigService,
    private readonly packages: OfflinePackageService,
    private readonly storage: MinioService,
  ) {}

  @Get('me')
  async list(@CurrentUser() user: AuthenticatedUser) {
    const items = await this.db.offlineDownload.findMany({
      where: {
        userId: user.id,
        OR: [{ pendingUntil: null }, { pendingUntil: { gt: new Date() } }],
      },
      select: {
        movieId: true,
        deviceId: true,
        createdAt: true,
        movie: { select: { title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return {
      items,
      limit: this.config.get<number>('OFFLINE_DOWNLOAD_LIMIT') ?? 10,
    };
  }

  @Delete(':movieId/:deviceId')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('movieId', ParseUUIDPipe) movieId: string,
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
  ) {
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
      await tx.offlineDownload.deleteMany({
        where: { userId: user.id, movieId, deviceId },
      });
    });
    return { removed: true };
  }

  @Post(':movieId')
  async request(
    @CurrentUser() user: AuthenticatedUser,
    @Param('movieId', ParseUUIDPipe) movieId: string,
    @Body() dto: DownloadRequest,
  ) {
    const { deviceId, quality } = dto;
    const movie = await this.db.movie.findUnique({
      where: { id: movieId },
      select: {
        status: true,
        seriesId: true,
        series: { select: { status: true } },
        videos: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { subtitles: { orderBy: { id: 'asc' } } },
        },
      },
    });
    if (!movie || isHiddenFromViewers(movie)) throw new NotFoundException();
    const video = movie.videos[0];
    const master = video?.hlsMasterPath;
    if (
      !video ||
      video.status !== 'READY' ||
      !master ||
      !Array.isArray(video.renditions)
    )
      throw new NotFoundException();
    const playlist =
      master.slice(0, master.lastIndexOf('/') + 1) + quality + '/index.m3u8';
    if (
      !video.renditions.some(
        (r) =>
          r &&
          typeof r === 'object' &&
          'playlistPath' in r &&
          r.playlistPath === playlist,
      )
    )
      throw new NotFoundException('Quality unavailable');
    const expiresAt = await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
      const subscription = await tx.userSubscription.findFirst({
        where: { userId: user.id, expiresAt: { gt: new Date() } },
        orderBy: { expiresAt: 'desc' },
        select: { expiresAt: true },
      });
      if (!subscription) throw new ForbiddenException('Premium required');
      const identity = { userId: user.id, movieId, deviceId };
      const existing = await tx.offlineDownload.findUnique({
        where: { userId_movieId_deviceId: identity },
      });
      const pendingUntil = new Date(Date.now() + 60 * 60_000);
      if (existing?.pendingUntil) {
        await tx.offlineDownload.updateMany({
          where: identity,
          data: { pendingUntil },
        });
      }
      if (!existing) {
        await tx.offlineDownload.deleteMany({
          where: { userId: user.id, pendingUntil: { lte: new Date() } },
        });
        const used = await tx.offlineDownload.count({
          where: { userId: user.id },
        });
        if (used >= (this.config.get<number>('OFFLINE_DOWNLOAD_LIMIT') ?? 10))
          throw new ConflictException('Download limit reached');
        await tx.offlineDownload.create({
          data: { ...identity, pendingUntil },
        });
      }
      return subscription.expiresAt;
    });
    const product = await this.packages.prepare({
      videoId: video.id,
      movieId,
      playlist,
      tracks: video.subtitles.map(
        ({ id, objectKey, format, label, language }) => ({
          id,
          objectKey,
          format,
          label,
          language,
        }),
      ),
    });
    // Packaging runs outside database locks. A removal may have freed the
    // slot in the meantime, so check it before issuing a fresh signed URL.
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
      const reserved = await tx.offlineDownload.findUnique({
        where: {
          userId_movieId_deviceId: { userId: user.id, movieId, deviceId },
        },
      });
      if (
        !reserved ||
        (reserved.pendingUntil &&
          reserved.pendingUntil.getTime() <= Date.now()) ||
        expiresAt.getTime() <= Date.now()
      )
        throw new ConflictException(
          'Download reservation is no longer active.',
        );
      if (product.state === 'preparing') return { ...product, expiresAt };
      const current = await tx.userSubscription.findFirst({
        where: { userId: user.id, expiresAt: { gt: new Date() } },
        orderBy: { expiresAt: 'desc' },
        select: { expiresAt: true },
      });
      if (!current) throw new ForbiddenException('Premium required');
      if (reserved.pendingUntil)
        await tx.offlineDownload.updateMany({
          where: { userId: user.id, movieId, deviceId },
          data: { pendingUntil: null },
        });
      return {
        state: 'ready',
        expiresAt: current.expiresAt,
        bytes: product.bytes,
        version: product.version,
        url: this.storage.offlineUrl(product.key, current.expiresAt),
      };
    });
  }
}

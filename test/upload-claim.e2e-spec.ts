import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../src/prisma/prisma.service';
import { withUploadClaim } from '../src/uploads/upload-claim';

describe('upload worker exclusion on PostgreSQL', () => {
  const config = new ConfigService({ DATABASE_URL: process.env.DATABASE_URL });
  const first = new PrismaService(config);
  const second = new PrismaService(config);
  afterAll(async () => {
    await Promise.all([first.$disconnect(), second.$disconnect()]);
  });

  it('excludes another worker while copying and releases the claim on failure', async () => {
    const key = 'movie:' + randomUUID();
    const competingWrite = jest.fn().mockResolvedValue('done');
    await expect(
      withUploadClaim(first, key, async () => {
        await expect(
          withUploadClaim(second, key, competingWrite),
        ).rejects.toMatchObject({ status: 409 });
        expect(competingWrite).not.toHaveBeenCalled();
        throw new Error('copy failed');
      }),
    ).rejects.toThrow('copy failed');
    await expect(withUploadClaim(second, key, competingWrite)).resolves.toBe(
      'done',
    );
    expect(competingWrite).toHaveBeenCalledTimes(1);
  });
});

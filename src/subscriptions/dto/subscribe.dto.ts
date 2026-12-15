import { IsOptional, IsUUID } from 'class-validator';

export class SubscribeDto {
  /** Older clients omit this key. Updated clients persist one per pending intent. */
  @IsOptional()
  @IsUUID('4')
  idempotencyKey?: string;

  /** Reject a pending write retried by a client after switching accounts. */
  @IsOptional()
  @IsUUID('4')
  requestUserId?: string;

  @IsUUID('4')
  planId!: string;
}

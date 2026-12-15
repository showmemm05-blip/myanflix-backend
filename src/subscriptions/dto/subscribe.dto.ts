import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class SubscribeDto {
  @IsUUID('4')
  idempotencyKey!: string;

  /** The active expiry displayed before confirmation, or zero for a new plan. */
  @IsInt()
  @Min(0)
  expectedExpiryMs!: number;

  /** Reject a pending write retried by a client after switching accounts. */
  @IsOptional()
  @IsUUID('4')
  requestUserId?: string;

  @IsUUID('4')
  planId!: string;
}

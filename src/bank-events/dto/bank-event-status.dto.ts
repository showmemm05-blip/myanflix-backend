import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsUUID,
  Matches,
  ValidateNested,
} from 'class-validator';
import {
  IDEMPOTENCY_KEY_PATTERN,
  MAX_BANK_EVENTS_PER_BATCH,
} from './bank-event-batch.dto';

class BankEventStatusReference {
  @IsUUID('4')
  transactionId!: string;

  @Matches(IDEMPOTENCY_KEY_PATTERN)
  idempotencyKey!: string;
}

export class BankEventStatusBatchDto {
  @ValidateNested({ each: true })
  @Type(() => BankEventStatusReference)
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_BANK_EVENTS_PER_BATCH)
  transactions!: BankEventStatusReference[];
}

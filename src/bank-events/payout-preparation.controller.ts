import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  IsBoolean,
  Equals,
  IsInt,
  Length,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { RequirePermissions } from '../roles/decorators/permissions.decorator';
import { PermissionsGuard } from '../roles/guards/permissions.guard';
import { RequireMachinePermission } from './machine-permissions';
import { MachineTokenGuard } from './machine-token.guard';
import { PayoutPreparationService } from './payout-preparation.service';

class ClaimPreparationDto {
  @IsUUID()
  paymentAccountId!: string;
}

class MonitorClaimDto extends ClaimPreparationDto {
  @IsOptional()
  @IsInt()
  protocolVersion?: number;
}

class ReceiptRecoveryDto extends ClaimPreparationDto {
  @IsOptional()
  @IsUUID()
  attemptId?: string;
}

class MatchBankReceiptDto {
  @IsUUID()
  attemptId!: string;

  @IsString()
  @Matches(/^(?=.*\d)[a-z0-9]{6,64}$/i)
  txCode!: string;
}

class ConfirmBankFailureDto {
  @IsUUID()
  attemptId!: string;

  @IsString()
  @Length(6, 120)
  @Matches(/^\S(?:[^\r\n\x00-\x1f]*\S)$/u)
  bankFailureReference!: string;

  @Equals(true)
  confirmedFinalFailure!: boolean;
}

class QueuePreparationDto extends ClaimPreparationDto {
  @IsString()
  @MaxLength(80)
  @Matches(/^[A-Za-z0-9 .,\-_]*$/)
  notes!: string;

  @IsOptional()
  @IsBoolean()
  retryExpired?: boolean;
}

class ReportPreparationDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  reason?: string;
}

class PayoutReceiptDto {
  @IsOptional()
  @Matches(/^\d{1,10}(?:\.\d{1,2})?$/)
  receiptAmount?: string;

  @IsOptional()
  @Matches(/^[^\s\x00-\x1f]{1,64}$/u)
  deviceSerial?: string;

  @IsString()
  @Matches(/^(?=.*\d)[a-z0-9]{6,64}$/i)
  txCode!: string;

  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(/T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/)
  occurredAt?: string;
}

@UseGuards(PermissionsGuard)
@RequirePermissions('WITHDRAWALS.APPROVE')
@Controller('withdrawals/:id/payout-preparation')
export class AdminPayoutPreparationController {
  constructor(private readonly preparations: PayoutPreparationService) {}

  @Get()
  status(@Param('id', ParseUUIDPipe) id: string) {
    return this.preparations.status(id);
  }

  @Get('receipt')
  @Header('Cache-Control', 'private, no-store')
  @RequirePermissions('WITHDRAWALS.BANK_EVIDENCE')
  receipt(@Param('id', ParseUUIDPipe) id: string) {
    return this.preparations.receipt(id);
  }

  @Post()
  queue(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() request: QueuePreparationDto,
  ) {
    return this.preparations.queue(
      id,
      request.paymentAccountId,
      request.notes.trim(),
      admin.id,
    );
  }
  @Post('reconcile-receipt')
  matchReceipt(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() request: MatchBankReceiptDto,
  ) {
    return this.preparations.matchBankReceipt(
      id,
      request.attemptId,
      request.txCode,
      admin,
    );
  }

  @Post('confirm-failure')
  confirmBankFailure(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() request: ConfirmBankFailureDto,
  ) {
    return this.preparations.confirmBankFailure(
      id,
      request.attemptId,
      request.bankFailureReference,
      admin,
    );
  }
}

@Public()
@UseGuards(MachineTokenGuard)
@RequireMachinePermission('BANK_EVENTS.INGEST')
@Controller('bank-events/payout-preparations')
export class MonitorPayoutPreparationController {
  constructor(private readonly preparations: PayoutPreparationService) {}

  @Post('claim')
  claim(@Body() request: MonitorClaimDto) {
    return this.preparations.claim(
      request.paymentAccountId,
      request.protocolVersion,
    );
  }

  @Post('waiting-for-receipt')
  @Header('Cache-Control', 'private, no-store')
  waitingForReceipt(@Body() request: ReceiptRecoveryDto) {
    return this.preparations.waitingForReceipt(
      request.paymentAccountId,
      request.attemptId,
    );
  }

  @Post(':attemptId/dispatch')
  dispatch(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @Body() request: ClaimPreparationDto,
  ) {
    return this.preparations.dispatch(attemptId, request.paymentAccountId);
  }

  @Post(':attemptId/result')
  report(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @Body() request: ReportPreparationDto,
  ) {
    return this.preparations.report(attemptId, request.reason);
  }

  @Post(':attemptId/receipt-review')
  flagReceiptForReview(@Param('attemptId', ParseUUIDPipe) attemptId: string) {
    return this.preparations.flagReceiptForReview(attemptId);
  }

  @Post(':attemptId/receipt')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  saveReceipt(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @Body() request: PayoutReceiptDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.preparations.saveReceipt(
      attemptId,
      request.txCode,
      file?.buffer,
      request.occurredAt,
      request.receiptAmount,
      request.deviceSerial,
    );
  }
}

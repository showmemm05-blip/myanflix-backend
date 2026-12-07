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
      request.retryExpired,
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
  claim(@Body() request: ClaimPreparationDto) {
    return this.preparations.claim(request.paymentAccountId);
  }

  @Post('waiting-for-receipt')
  @Header('Cache-Control', 'private, no-store')
  waitingForReceipt(@Body() request: ClaimPreparationDto) {
    return this.preparations.waitingForReceipt(request.paymentAccountId);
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
    );
  }
}

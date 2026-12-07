import { Module } from '@nestjs/common';
import { MinioService } from '../common/storage/minio.service';
import { StorageService } from '../common/storage/storage.service';
import { RealtimeModule } from '../realtime/realtime.module';
import { PaymentAccountsModule } from '../payment-accounts/payment-accounts.module';
import { WithdrawalsModule } from '../withdrawals/withdrawals.module';
import { BankEventsBindingController } from './bank-events-binding.controller';
import { BankEventsBindingModule } from './bank-events-binding.module';
import { BankEventsController } from './bank-events.controller';
import { BankEventsService } from './bank-events.service';
import { MachineTokenGuard } from './machine-token.guard';
import {
  AdminPayoutPreparationController,
  MonitorPayoutPreparationController,
} from './payout-preparation.controller';
import { PayoutPreparationService } from './payout-preparation.service';

/**
 * Bank transfer verification for the phone monitor. Payout receipts reuse
 * WithdrawalsService to save the sending account and its ledger entry.
 * AuditService is global; MinioService/StorageService are provided
 * per-module like everywhere else. The device pin (SEC-004) comes from
 * BankEventsBindingModule, shared with the realtime handshake;
 * PermissionsGuard for the staff binding routes comes from the global
 * RolesModule.
 */
@Module({
  imports: [RealtimeModule, PaymentAccountsModule, BankEventsBindingModule, WithdrawalsModule],
  controllers: [
    BankEventsController,
    BankEventsBindingController,
    AdminPayoutPreparationController,
    MonitorPayoutPreparationController,
  ],
  providers: [
    BankEventsService,
    MachineTokenGuard,
    PayoutPreparationService,
    MinioService,
    StorageService,
  ],
})
export class BankEventsModule {}

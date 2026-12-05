import { Module } from '@nestjs/common';
import { BillingController, PaymentsController } from './billing.controller';
import { BillingService } from './billing.service';

@Module({
  controllers: [BillingController, PaymentsController],
  providers: [BillingService],
})
export class BillingModule {}
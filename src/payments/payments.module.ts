import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { InventoryModule } from '../inventory/inventory.module';

import { PaymentsController } from './payments.controller';
import { MockPayWebhookController } from './mockpay-webhook.controller';
import { PaymentsService } from './payments.service';

import { PAYMENT_PROVIDER } from './providers/payment-provider.interface';
import { MockPayAdapter } from './providers/mockpay.adapter';

@Module({
  imports: [PrismaModule, InventoryModule],
  controllers: [
    PaymentsController,
    MockPayWebhookController,
  ],
  providers: [
    PaymentsService,
    MockPayAdapter,
    {
      provide: PAYMENT_PROVIDER,
      useExisting: MockPayAdapter,
    },
  ],
})
export class PaymentsModule {}
import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { InventoryExpirationService } from './inventory-expiration.service';
import { InventoryService } from './inventory.service';

@Module({
  imports: [PrismaModule],
  providers: [InventoryService, InventoryExpirationService],
  exports: [InventoryService],
})
export class InventoryModule {}
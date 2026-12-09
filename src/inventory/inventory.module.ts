
import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';

import { InventoryController } from './inventory.controller';
import { InventoryExpirationService } from './inventory-expiration.service';
import { InventoryService } from './inventory.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [InventoryController],
  providers: [
    InventoryService,
    InventoryExpirationService,
  ],
  exports: [InventoryService],
})
export class InventoryModule {}

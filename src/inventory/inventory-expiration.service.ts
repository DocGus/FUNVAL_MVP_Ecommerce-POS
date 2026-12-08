import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { ReservationStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryService } from './inventory.service';

@Injectable()
export class InventoryExpirationService {
  private readonly logger = new Logger(InventoryExpirationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  @Cron('* * * * *')
  async releaseExpiredReservations(): Promise<void> {
    const now = new Date();

    const expiredReservations =
      await this.prisma.inventoryReservation.findMany({
        where: {
          status: ReservationStatus.ACTIVE,
          expiresAt: {
            lte: now,
          },
        },
        select: {
          orderItem: {
            select: {
              orderId: true,
            },
          },
        },
      });

    const orderIds = [
      ...new Set(
        expiredReservations.map(
          (reservation) => reservation.orderItem.orderId,
        ),
      ),
    ];

    for (const orderId of orderIds) {
      try {
        await this.expireOrder(orderId, now);
      } catch (error) {
        this.logger.error(
          `No se pudo procesar la expiración del pedido ${orderId}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }

  private async expireOrder(
    orderId: string,
    now: Date,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            select: {
              id: true,
              productId: true,
            },
          },
          payments: {
            where: {
              status: 'SUCCEEDED',
            },
            select: {
              id: true,
            },
          },
        },
      });

      if (!order || order.status !== 'PENDING') {
        return;
      }

      if (order.payments.length > 0) {
        return;
      }

      const itemIds = order.items.map((item) => item.id);

      if (itemIds.length === 0) {
        return;
      }

      await this.inventoryService.lockProducts(
        tx,
        order.items.map((item) => item.productId),
      );

      // Comprobamos nuevamente el pedido después de obtener los bloqueos.
      const currentOrder = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          payments: {
            where: {
              status: 'SUCCEEDED',
            },
            select: {
              id: true,
            },
          },
        },
      });

      if (
        !currentOrder ||
        currentOrder.status !== 'PENDING' ||
        currentOrder.payments.length > 0
      ) {
        return;
      }

      const hasExpiredReservation =
        await tx.inventoryReservation.findFirst({
          where: {
            orderItemId: {
              in: itemIds,
            },
            status: ReservationStatus.ACTIVE,
            expiresAt: {
              lte: now,
            },
          },
          select: {
            id: true,
          },
        });

      if (!hasExpiredReservation) {
        return;
      }

      await tx.inventoryReservation.updateMany({
        where: {
          orderItemId: {
            in: itemIds,
          },
          status: ReservationStatus.ACTIVE,
        },
        data: {
          status: ReservationStatus.RELEASED,
        },
      });

      await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
        },
      });
    });
  }
}
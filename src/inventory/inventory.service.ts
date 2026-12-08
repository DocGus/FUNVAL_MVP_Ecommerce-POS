import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma, ReservationStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type InventoryDb = Pick<Prisma.TransactionClient, 'inventoryReservation'>;

@Injectable()
export class InventoryService {
  private readonly reservationMinutes = 15;

  constructor(private readonly prisma: PrismaService) {}

  async getReservedQuantities(
    productIds: string[],
    db: InventoryDb = this.prisma,
  ): Promise<Map<string, number>> {
    const reserved = new Map<string, number>();

    if (productIds.length === 0) {
      return reserved;
    }

    const reservations = await db.inventoryReservation.findMany({
      where: {
        status: ReservationStatus.ACTIVE,
        expiresAt: {
          gt: new Date(),
        },
        orderItem: {
          productId: {
            in: productIds,
          },
        },
      },
      select: {
        quantity: true,
        orderItem: {
          select: {
            productId: true,
          },
        },
      },
    });

    for (const reservation of reservations) {
      const productId = reservation.orderItem.productId;
      const current = reserved.get(productId) ?? 0;

      reserved.set(productId, current + reservation.quantity);
    }

    return reserved;
  }

  async lockProducts(
    tx: Prisma.TransactionClient,
    productIds: string[],
  ): Promise<void> {
    const sortedIds = [...new Set(productIds)].sort();

    for (const productId of sortedIds) {
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM products
        WHERE id = ${productId}::uuid
        FOR UPDATE
      `;
    }
  }

  async reserveOrder(orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            include: {
              reservation: true,
            },
          },
        },
      });

      if (!order) {
        throw new NotFoundException('Pedido no encontrado');
      }

      if (order.status !== 'PENDING') {
        throw new BadRequestException(
          'Solo se pueden reservar artículos de pedidos pendientes',
        );
      }

      if (order.items.length === 0) {
        throw new BadRequestException(
          'El pedido no contiene artículos para reservar',
        );
      }

      const now = new Date();
      const expiresAt = new Date(
        order.createdAt.getTime() + this.reservationMinutes * 60 * 1000,
      );

      if (expiresAt <= now) {
        throw new ConflictException(
          'El tiempo para reservar este pedido venció',
        );
      }

      for (const item of order.items) {
        if (item.reservation) {
          const reservationIsValid =
            item.reservation.status === ReservationStatus.ACTIVE &&
            item.reservation.expiresAt > now;

          if (!reservationIsValid) {
            throw new ConflictException(
              'El pedido contiene una reserva vencida o liberada',
            );
          }
        }
      }

      const itemsToReserve = order.items.filter(
        (item) => !item.reservation,
      );

      if (itemsToReserve.length === 0) {
        return order;
      }

      const productIds = order.items.map((item) => item.productId);

      await this.lockProducts(tx, productIds);

      const products = await tx.product.findMany({
        where: {
          id: {
            in: [...new Set(productIds)],
          },
        },
        select: {
          id: true,
          stock: true,
          isActive: true,
        },
      });

      const productsById = new Map(
        products.map((product) => [product.id, product]),
      );

      const reservedQuantities = await this.getReservedQuantities(
        productIds,
        tx,
      );

      const requestedByProduct = new Map<string, number>();

      for (const item of itemsToReserve) {
        const current = requestedByProduct.get(item.productId) ?? 0;

        requestedByProduct.set(
          item.productId,
          current + item.quantity,
        );
      }

      for (const [productId, requestedQuantity] of requestedByProduct) {
        const product = productsById.get(productId);

        if (!product || !product.isActive) {
          throw new BadRequestException(
            'Uno de los productos del pedido no está disponible',
          );
        }

        const reservedQuantity = reservedQuantities.get(productId) ?? 0;
        const availableStock = product.stock - reservedQuantity;

        if (requestedQuantity > availableStock) {
          throw new ConflictException(
            `Stock insuficiente para el producto ${productId}`,
          );
        }
      }

      for (const item of itemsToReserve) {
        await tx.inventoryReservation.create({
          data: {
            orderItemId: item.id,
            quantity: item.quantity,
            status: ReservationStatus.ACTIVE,
            createdAt: order.createdAt,
            expiresAt,
          },
        });
      }

      return tx.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            include: {
              reservation: true,
            },
          },
        },
      });
    });
  }
}
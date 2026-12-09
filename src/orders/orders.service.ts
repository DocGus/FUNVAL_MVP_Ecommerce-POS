
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
  ReservationStatus,
  Prisma,
} from '../generated/prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateManualOrderDto } from './dto/create-manual-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

type AuthUser = {
  sub: string;
  role: 'ADMIN' | 'CASHIER' | 'CUSTOMER';
};

@Injectable()
export class OrdersService {
  private readonly reservationMinutes = 15;

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
  ) {}

  private async getValidatedProducts(
    tx: Prisma.TransactionClient,
    items: { productId: string; quantity: number }[],
  ) {
    const quantities = new Map<string, number>();

    for (const item of items) {
      quantities.set(
        item.productId,
        (quantities.get(item.productId) ?? 0) + item.quantity,
      );
    }

    const productIds = [...quantities.keys()].sort();

    await this.inventory.lockProducts(tx, productIds);

    const products = await tx.product.findMany({
      where: {
        id: { in: productIds },
        isActive: true,
      },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException(
        'Uno o más productos no existen o están inactivos',
      );
    }

    const reserved = await this.inventory.getReservedQuantities(
      productIds,
      tx,
    );

    let total = new Prisma.Decimal(0);

    for (const product of products) {
      const requested = quantities.get(product.id) ?? 0;
      const available = product.stock - (reserved.get(product.id) ?? 0);

      if (requested > available) {
        throw new ConflictException(
          `Stock insuficiente para el producto ${product.name}`,
        );
      }

      total = total.plus(product.salePrice.mul(requested));
    }

    return { products, quantities, total };
  }

  private async createItems(
    tx: Prisma.TransactionClient,
    orderId: string,
    products: {
      id: string;
      salePrice: Prisma.Decimal;
    }[],
    quantities: Map<string, number>,
  ) {
    return Promise.all(
      products.map((product) =>
        tx.orderItem.create({
          data: {
            orderId,
            productId: product.id,
            quantity: quantities.get(product.id)!,
            unitPrice: product.salePrice,
          },
        }),
      ),
    );
  }

  private async createReservations(
    tx: Prisma.TransactionClient,
    orderId: string,
    createdAt: Date,
    items: { id: string; quantity: number }[],
  ) {
    const expiresAt = new Date(
      createdAt.getTime() + this.reservationMinutes * 60 * 1000,
    );

    if (expiresAt <= new Date()) {
      throw new ConflictException('El tiempo de reserva ya expiró');
    }

    await tx.inventoryReservation.createMany({
      data: items.map((item) => ({
        orderItemId: item.id,
        quantity: item.quantity,
        status: ReservationStatus.ACTIVE,
        createdAt,
        expiresAt,
      })),
    });
  }

  private async consumeReservations(
    tx: Prisma.TransactionClient,
    orderId: string,
  ) {
    const now = new Date();

    const orderItems = await tx.orderItem.findMany({
      where: { orderId },
    });

    if (orderItems.length === 0) {
      throw new ConflictException('El pedido no contiene productos');
    }

    const productIds = [
      ...new Set(orderItems.map((item) => item.productId)),
    ];

    // Bloqueamos los productos antes de comprobar las reservas.
    await this.inventory.lockProducts(tx, productIds);

    // Consultamos las reservas después de adquirir los bloqueos.
    const reservations = await tx.inventoryReservation.findMany({
      where: {
        status: ReservationStatus.ACTIVE,
        expiresAt: { gt: now },
        orderItem: { orderId },
      },
    });

    const reservationsByItem = new Map(
      reservations.map((reservation) => [
        reservation.orderItemId,
        reservation,
      ]),
    );

    // Cada artículo debe tener una reserva activa por su cantidad exacta.
    for (const item of orderItems) {
      const reservation = reservationsByItem.get(item.id);

      if (!reservation || reservation.quantity !== item.quantity) {
        throw new ConflictException(
          'Las reservas del pedido expiraron o no coinciden con sus cantidades',
        );
      }
    }

    if (reservations.length !== orderItems.length) {
      throw new ConflictException(
        'El pedido contiene reservas inconsistentes',
      );
    }

    const quantities = new Map<string, number>();

    for (const item of orderItems) {
      quantities.set(
        item.productId,
        (quantities.get(item.productId) ?? 0) + item.quantity,
      );
    }

    // Verificamos que todavía exista el inventario físico necesario.
    for (const [productId, quantity] of quantities) {
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: { id: true, stock: true },
      });

      if (!product || product.stock < quantity) {
        throw new ConflictException(
          'No hay inventario físico suficiente para confirmar el pedido',
        );
      }
    }

    // Descontamos el inventario dentro de la transacción.
    for (const [productId, quantity] of quantities) {
      await tx.product.update({
        where: { id: productId },
        data: { stock: { decrement: quantity } },
      });
    }

    // Consumimos únicamente las reservas que siguen activas y vigentes.
    const result = await tx.inventoryReservation.updateMany({
      where: {
        status: ReservationStatus.ACTIVE,
        expiresAt: { gt: now },
        orderItem: { orderId },
      },
      data: { status: ReservationStatus.CONSUMED },
    });

    if (result.count !== orderItems.length) {
      throw new ConflictException(
        'No se pudieron consumir todas las reservas del pedido',
      );
    }
  }

  private async createVerifiedExternalPayment(
    tx: Prisma.TransactionClient,
    orderId: string,
    verifiedById: string,
    method: PaymentMethod,
    amount: Prisma.Decimal,
    externalReference?: string,
  ) {
    try {
      return await tx.payment.create({
        data: {
          orderId,
          verifiedById,
          provider: PaymentProvider.EXTERNAL,
          method,
          status: PaymentStatus.SUCCEEDED,
          amount,
          ...(externalReference
            ? { externalTransactionId: externalReference }
            : {}),
          createdAt: new Date(),
          verifiedAt: new Date(),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'La referencia de pago ya está registrada',
        );
      }

      throw error;
    }
  }

  async createOnline(userId: string, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: {
          id: dto.addressId,
          userId,
        },
      });

      if (!address) {
        throw new BadRequestException(
          'La dirección no existe o no pertenece al cliente',
        );
      }

      const { products, quantities, total } =
        await this.getValidatedProducts(tx, dto.items);

      const order = await tx.order.create({
        data: {
          userId,
          status: OrderStatus.PENDING,
          source: OrderSource.ONLINE,
          recipient: address.recipient,
          phone: address.phone,
          deliveryAddress: address.address,
          deliveryReferences: address.addressReference,
          total,
          createdAt: new Date(),
        },
      });

      const items = await this.createItems(
        tx,
        order.id,
        products,
        quantities,
      );

      await this.createReservations(
        tx,
        order.id,
        order.createdAt,
        items,
      );

      return this.findOneWithTransaction(tx, order.id);
    });
  }

  async createManual(user: AuthUser, dto: CreateManualOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      const { products, quantities, total } =
        await this.getValidatedProducts(tx, dto.items);

      const isPaid = dto.paymentCondition === 'PAID';

      const order = await tx.order.create({
        data: {
          createdById: user.sub,
          status: isPaid ? OrderStatus.PAID : OrderStatus.PENDING,
          source: OrderSource.MANUAL,
          recipient: dto.recipient,
          phone: dto.phone,
          deliveryAddress: dto.deliveryAddress,
          deliveryReferences: dto.deliveryReferences,
          total,
          createdAt: new Date(),
        },
      });

      const items = await this.createItems(
        tx,
        order.id,
        products,
        quantities,
      );

      if (isPaid) {
        if (!dto.paymentMethod) {
          throw new BadRequestException(
            'El método de pago es obligatorio para pedidos pagados',
          );
        }

        // El inventario ya fue validado y bloqueado por getValidatedProducts.
        for (const [productId, quantity] of quantities) {
          await tx.product.update({
            where: { id: productId },
            data: { stock: { decrement: quantity } },
          });
        }

        await this.createVerifiedExternalPayment(
          tx,
          order.id,
          user.sub,
          dto.paymentMethod,
          total,
          dto.externalReference,
        );
      } else {
        await this.createReservations(
          tx,
          order.id,
          order.createdAt,
          items,
        );
      }

      return this.findOneWithTransaction(tx, order.id);
    });
  }

  async findAll(user: AuthUser) {
    return this.prisma.order.findMany({
      where:
        user.role === 'CUSTOMER'
          ? { userId: user.sub }
          : {},
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true },
            },
            reservation: true,
          },
        },
        payments: {
          select: {
            id: true,
            method: true,
            status: true,
            amount: true,
            currency: true,
            createdAt: true,
            verifiedAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: AuthUser) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true },
            },
            reservation: true,
          },
        },
        payments: {
          select: {
            id: true,
            method: true,
            status: true,
            amount: true,
            currency: true,
            createdAt: true,
            verifiedAt: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Pedido no encontrado');
    }

    if (user.role === 'CUSTOMER' && order.userId !== user.sub) {
      throw new ForbiddenException('No puedes consultar este pedido');
    }

    return order;
  }

  private async findOneWithTransaction(
    tx: Prisma.TransactionClient,
    id: string,
  ) {
    return tx.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true },
            },
            reservation: true,
          },
        },
        payments: {
          select: {
            id: true,
            method: true,
            status: true,
            amount: true,
            currency: true,
            createdAt: true,
            verifiedAt: true,
          },
        },
      },
    });
  }

  async update(id: string, user: AuthUser, dto: UpdateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
      });

      if (!order) {
        throw new NotFoundException('Pedido no encontrado');
      }

      if (
        order.status !== OrderStatus.PENDING &&
        order.status !== OrderStatus.PAID &&
        order.status !== OrderStatus.SHIPPING
      ) {
        throw new BadRequestException(
          'El pedido ya se encuentra en un estado final',
        );
      }

      const target = dto.status;

      if (target === OrderStatus.CANCELLED) {
        if (order.status !== OrderStatus.PENDING) {
          throw new BadRequestException(
            'Solo se pueden cancelar pedidos pendientes',
          );
        }

        if (
          user.role === 'CASHIER' &&
          order.source !== OrderSource.MANUAL
        ) {
          throw new ForbiddenException(
            'El cajero solo puede cancelar pedidos manuales',
          );
        }

        if (user.role !== 'ADMIN' && user.role !== 'CASHIER') {
          throw new ForbiddenException();
        }

        const items = await tx.orderItem.findMany({
          where: { orderId: id },
          select: { productId: true },
        });

        await this.inventory.lockProducts(
          tx,
          items.map((item) => item.productId),
        );

        await tx.inventoryReservation.updateMany({
          where: {
            orderItem: { orderId: id },
            status: ReservationStatus.ACTIVE,
          },
          data: { status: ReservationStatus.RELEASED },
        });
      } else if (target === OrderStatus.PAID) {
        if (
          order.source !== OrderSource.MANUAL ||
          order.status !== OrderStatus.PENDING
        ) {
          throw new BadRequestException(
            'Solo se pueden confirmar manualmente pedidos manuales pendientes',
          );
        }

        if (user.role !== 'ADMIN' && user.role !== 'CASHIER') {
          throw new ForbiddenException();
        }

        if (!dto.paymentMethod) {
          throw new BadRequestException(
            'Debes indicar el método de pago',
          );
        }

        await this.consumeReservations(tx, id);

        await this.createVerifiedExternalPayment(
          tx,
          id,
          user.sub,
          dto.paymentMethod,
          order.total,
          dto.externalReference,
        );
      } else if (target === OrderStatus.SHIPPING) {
        if (
          user.role !== 'ADMIN' ||
          order.status !== OrderStatus.PAID
        ) {
          throw new ForbiddenException(
            'Solo ADMIN puede iniciar el envío de un pedido pagado',
          );
        }
      } else if (target === OrderStatus.DELIVERED) {
        if (
          user.role !== 'ADMIN' ||
          order.status !== OrderStatus.SHIPPING
        ) {
          throw new ForbiddenException(
            'Solo ADMIN puede entregar un pedido en envío',
          );
        }
      } else {
        throw new BadRequestException(
          'Transición de estado no permitida',
        );
      }

      return tx.order.update({
        where: { id },
        data: { status: target },
        include: {
          items: true,
          payments: true,
        },
      });
    });
  }
}

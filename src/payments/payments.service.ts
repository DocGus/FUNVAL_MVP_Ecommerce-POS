
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
  Prisma,
} from '../generated/prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';

import { PAYMENT_PROVIDER } from './providers/payment-provider.interface';
import type {
  PaymentProviderAdapter,
} from './providers/payment-provider.interface';

import { MockPayWebhookDto } from './dto/mockpay-webhook.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly inventory: InventoryService,
    @Inject(PAYMENT_PROVIDER)
    private readonly paymentProvider: PaymentProviderAdapter,
  ) {}

  async createCheckout(orderId: string, userId: string) {
    const currency =
      this.config.getOrThrow<string>('MOCKPAY_CURRENCY');

    const result = await this.prisma.$transaction(async (tx) => {
      // Serializa la creación del pago frente a cambios del pedido.
      await tx.$queryRaw`
        SELECT id
        FROM orders
        WHERE id = ${orderId}::uuid
        FOR UPDATE
      `;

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

      if (order.userId !== userId) {
        throw new ForbiddenException(
          'No puedes pagar un pedido que no te pertenece',
        );
      }

      if (
        order.source !== OrderSource.ONLINE ||
        order.status !== OrderStatus.PENDING
      ) {
        throw new ConflictException(
          'Solo puedes pagar pedidos online pendientes',
        );
      }

      const now = new Date();

      const reservationsAreValid =
        order.items.length > 0 &&
        order.items.every(
          (item) =>
            item.reservation?.status === 'ACTIVE' &&
            item.reservation.expiresAt > now &&
            item.reservation.quantity === item.quantity,
        );

      if (!reservationsAreValid) {
        throw new ConflictException(
          'El pedido ya no tiene reservas de inventario vigentes',
        );
      }

      const existingPayment = await tx.payment.findFirst({
        where: {
          orderId,
          provider: PaymentProvider.MOCKPAY,
          status: PaymentStatus.PENDING,
        },
      });

      if (existingPayment) {
        if (!existingPayment.checkoutUrl) {
          throw new ConflictException(
            'Ya existe un intento de pago cuyo resultado externo está pendiente de reconciliación. No se creará otro intento automáticamente.',
          );
        }

        return {
          payment: existingPayment,
          shouldCreateCheckout: false,
        };
      }

      const payment = await tx.payment.create({
        data: {
          orderId,
          provider: PaymentProvider.MOCKPAY,
          method: PaymentMethod.CARD,
          status: PaymentStatus.PENDING,
          amount: order.total,
          currency,
          createdAt: now,
        },
      });

      return {
        payment,
        shouldCreateCheckout: true,
      };
    });

    if (!result.shouldCreateCheckout) {
      return {
        paymentId: result.payment.id,
        status: result.payment.status,
        amount: result.payment.amount,
        currency: result.payment.currency,
        checkoutUrl: result.payment.checkoutUrl,
        reused: true,
      };
    }

    // La llamada externa ocurre después de guardar el intento local.
    // Si falla, el Payment permanece PENDING.
    const checkout = await this.paymentProvider.createCheckout({
      amount: result.payment.amount.toNumber(),
      currency: result.payment.currency,
      orderId,
    });

    const payment = await this.prisma.payment.update({
      where: { id: result.payment.id },
      data: {
        externalTransactionId: checkout.transactionId,
        checkoutUrl: checkout.checkoutUrl,
      },
    });

    return {
      paymentId: payment.id,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      checkoutUrl: payment.checkoutUrl,
      reused: false,
    };
  }

  async handleMockPayWebhook(dto: MockPayWebhookDto) {
    // El evento y el estado deben ser coherentes.
    const eventMatchesStatus =
      (dto.event === 'payment.succeeded' &&
        dto.status === 'SUCCEEDED') ||
      (dto.event === 'payment.failed' &&
        dto.status === 'FAILED');

    if (!eventMatchesStatus) {
      throw new BadRequestException(
        'El evento recibido no coincide con el estado del pago',
      );
    }

    const expectedCurrency =
      this.config.getOrThrow<string>('MOCKPAY_CURRENCY');

    if (dto.currency !== expectedCurrency) {
      throw new BadRequestException(
        'La moneda recibida no coincide con la moneda configurada',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Localizamos el pago por el identificador externo.
      const existingPayment = await tx.payment.findFirst({
        where: {
          provider: PaymentProvider.MOCKPAY,
          externalTransactionId: dto.id,
        },
      });

      if (!existingPayment) {
        throw new NotFoundException(
          'No existe un pago asociado a esta transacción de MockPay',
        );
      }

      if (existingPayment.orderId !== dto.metadata.order_id) {
        throw new BadRequestException(
          'El pedido recibido no coincide con el pago registrado',
        );
      }

      if (
        !existingPayment.amount.equals(
          new Prisma.Decimal(dto.amount),
        )
      ) {
        throw new BadRequestException(
          'El importe recibido no coincide con el pago registrado',
        );
      }

      if (existingPayment.currency !== dto.currency) {
        throw new BadRequestException(
          'La moneda recibida no coincide con el pago registrado',
        );
      }

      // Serializamos las notificaciones del mismo pedido.
      await tx.$queryRaw`
        SELECT id
        FROM orders
        WHERE id = ${existingPayment.orderId}::uuid
        FOR UPDATE
      `;

      // Volvemos a consultar el pago después de adquirir el bloqueo.
      const payment = await tx.payment.findUnique({
        where: { id: existingPayment.id },
      });

      if (!payment) {
        throw new NotFoundException('Pago no encontrado');
      }

      const order = await tx.order.findUnique({
        where: { id: payment.orderId },
      });

      if (!order) {
        throw new NotFoundException('Pedido asociado no encontrado');
      }

      // Si el pago ya tiene un estado definitivo, no lo procesamos otra vez.
      if (payment.status !== PaymentStatus.PENDING) {
        const sameResult =
          payment.status ===
          (dto.status === 'SUCCEEDED'
            ? PaymentStatus.SUCCEEDED
            : PaymentStatus.FAILED);

        return {
          processed: false,
          duplicate: sameResult,
          requiresReview: !sameResult,
          message: sameResult
            ? 'La notificación ya había sido procesada'
            : 'Se recibió una notificación contradictoria para un pago definitivo. Requiere revisión manual.',
          paymentStatus: payment.status,
          orderStatus: order.status,
        };
      }

      const receivedAt = new Date();

      // CASO 1: MockPay informa que el pago falló.
      if (dto.status === 'FAILED') {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.FAILED,
            failureReason:
              dto.failure_reason ?? 'Pago rechazado por MockPay',
            notificationReceivedAt: receivedAt,
          },
        });

        if (order.status === OrderStatus.PENDING) {
          await this.inventory.releaseOrderReservations(
            tx,
            order.id,
          );

          await tx.order.update({
            where: { id: order.id },
            data: {
              status: OrderStatus.CANCELLED,
            },
          });
        }

        return {
          processed: true,
          paymentStatus: PaymentStatus.FAILED,
          orderStatus:
            order.status === OrderStatus.PENDING
              ? OrderStatus.CANCELLED
              : order.status,
        };
      }

      // CASO 2: El pago fue exitoso, pero el pedido ya no está pendiente.
      // Guardamos el resultado para trazabilidad, sin reactivar el pedido
      // ni descontar inventario nuevamente.
      if (order.status !== OrderStatus.PENDING) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.SUCCEEDED,
            notificationReceivedAt: receivedAt,
            failureReason:
              'Pago exitoso recibido para un pedido que ya no está pendiente. Requiere revisión manual.',
          },
        });

        return {
          processed: true,
          requiresReview: true,
          paymentStatus: PaymentStatus.SUCCEEDED,
          orderStatus: order.status,
        };
      }

      // CASO 3: El pago fue exitoso y el pedido sigue pendiente.
      // Consumimos las reservas y descontamos el inventario.
      const reservationsConsumed =
        await this.inventory.consumeOrderReservations(
          tx,
          order.id,
        );

      if (!reservationsConsumed) {
        // No se reactiva el pedido ni se descuenta stock.
        // Conservamos el pago exitoso para revisión manual.
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.SUCCEEDED,
            notificationReceivedAt: receivedAt,
            failureReason:
              'Pago exitoso recibido, pero las reservas no pudieron consumirse. Requiere revisión manual.',
          },
        });

        return {
          processed: true,
          requiresReview: true,
          paymentStatus: PaymentStatus.SUCCEEDED,
          orderStatus: order.status,
        };
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.SUCCEEDED,
          failureReason: null,
          notificationReceivedAt: receivedAt,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.PAID,
        },
      });

      return {
        processed: true,
        paymentStatus: PaymentStatus.SUCCEEDED,
        orderStatus: OrderStatus.PAID,
      };
    });
  }
}

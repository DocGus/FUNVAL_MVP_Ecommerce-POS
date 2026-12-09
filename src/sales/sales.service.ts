import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';
import { InventoryService } from '../inventory/inventory.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto/create-sale.dto';

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  async create(userId: string, dto: CreateSaleDto) {
    const quantityByProduct = new Map<string, number>();

    for (const item of dto.items) {
      const current = quantityByProduct.get(item.productId) ?? 0;

      quantityByProduct.set(
        item.productId,
        current + item.quantity,
      );
    }

    const productIds = [...quantityByProduct.keys()];

    return this.prisma.$transaction(async (tx) => {
      // 1. Localizar y bloquear la caja abierta.
      const openRegister = await tx.cashRegister.findFirst({
        where: { closedAt: null },
        select: { id: true },
      });

      if (!openRegister) {
        throw new ConflictException(
          'No existe una caja abierta para registrar ventas',
        );
      }

      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM cash_registers
        WHERE id = ${openRegister.id}::uuid
        FOR UPDATE
      `;

      // Comprobar nuevamente su estado después del bloqueo.
      const currentRegister = await tx.cashRegister.findFirst({
        where: {
          id: openRegister.id,
          closedAt: null,
        },
        select: { id: true },
      });

      if (!currentRegister) {
        throw new ConflictException(
          'La caja ya no está abierta',
        );
      }

      // 2. Bloquear productos en orden determinista.
      await this.inventoryService.lockProducts(
        tx,
        productIds,
      );

      // 3. Consultar los datos vigentes de los productos.
      const products = await tx.product.findMany({
        where: {
          id: { in: productIds },
        },
        select: {
          id: true,
          name: true,
          salePrice: true,
          stock: true,
          isActive: true,
        },
      });

      const productsById = new Map(
        products.map((product) => [product.id, product]),
      );

      // 4. Consultar las reservas que siguen vigentes.
      const reservedQuantities =
        await this.inventoryService.getReservedQuantities(
          productIds,
          tx,
        );

      let total = new Prisma.Decimal(0);

      const saleItems: {
        productId: string;
        quantity: number;
        unitPrice: Prisma.Decimal;
      }[] = [];

      // 5. Validar disponibilidad y calcular el total.
      for (const [productId, quantity] of quantityByProduct) {
        const product = productsById.get(productId);

        if (!product || !product.isActive) {
          throw new BadRequestException(
            'Uno de los productos no existe o está inactivo',
          );
        }

        const reserved = reservedQuantities.get(productId) ?? 0;
        const availableStock = product.stock - reserved;

        if (quantity > availableStock) {
          throw new ConflictException(
            `Stock insuficiente para ${product.name}. Disponible: ${availableStock}`,
          );
        }

        total = total.plus(
          product.salePrice.mul(quantity),
        );

        saleItems.push({
          productId,
          quantity,
          unitPrice: product.salePrice,
        });
      }

      // 6. Registrar venta y detalles históricos.
      const sale = await tx.sale.create({
        data: {
          userId,
          cashRegisterId: currentRegister.id,
          total,
          paymentMethod: dto.paymentMethod,
          createdAt: new Date(),
          items: {
            create: saleItems,
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          user: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      });

      // 7. Descontar existencia física dentro de la transacción.
      for (const item of saleItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      return sale;
    });
  }

  async findAll() {
    return this.prisma.sale.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
        cashRegister: {
          select: {
            id: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });
  }
}
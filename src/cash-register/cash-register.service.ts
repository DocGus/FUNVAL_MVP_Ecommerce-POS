import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { OpenCashRegisterDto } from './dto/open-cash-register.dto';
import { CloseCashRegisterDto } from './dto/close-cash-register.dto';

@Injectable()
export class CashRegisterService {
  constructor(private readonly prisma: PrismaService) {}

  async open(userId: string, dto: OpenCashRegisterDto) {
    try {
      return await this.prisma.cashRegister.create({
        data: {
          openedById: userId,
          openingAmount: new Prisma.Decimal(dto.openingAmount),
          openedAt: new Date(),
        },
        include: {
          openedBy: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya existe una caja abierta',
        );
      }

      throw error;
    }
  }

  async findOpen() {
    return this.prisma.cashRegister.findFirst({
      where: { closedAt: null },
      include: {
        openedBy: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });
  }

  async close(userId: string, dto: CloseCashRegisterDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Localizar la caja que todavía está abierta.
      const openRegister = await tx.cashRegister.findFirst({
        where: { closedAt: null },
        select: { id: true },
      });

      if (!openRegister) {
        throw new ConflictException(
          'No existe una caja abierta para cerrar',
        );
      }

      // 2. Bloquear la misma fila que bloquea SalesService.
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM cash_registers
        WHERE id = ${openRegister.id}::uuid
        FOR UPDATE
      `;

      // 3. Comprobar nuevamente que continúa abierta.
      const currentRegister = await tx.cashRegister.findFirst({
        where: {
          id: openRegister.id,
          closedAt: null,
        },
        select: {
          id: true,
          openingAmount: true,
        },
      });

      if (!currentRegister) {
        throw new ConflictException(
          'La caja ya fue cerrada',
        );
      }

      // 4. Sumar únicamente las ventas POS pagadas en efectivo.
      const cashSales = await tx.sale.aggregate({
        where: {
          cashRegisterId: currentRegister.id,
          paymentMethod: 'CASH',
        },
        _sum: {
          total: true,
        },
      });

      const totalCashSales =
        cashSales._sum.total ?? new Prisma.Decimal(0);

      // 5. Calcular la conciliación utilizando Decimal.
      const expectedCash =
        currentRegister.openingAmount.plus(totalCashSales);

      const closingAmount =
        new Prisma.Decimal(dto.closingAmount);

      const difference = closingAmount.minus(expectedCash);

      // 6. Persistir el cierre y su responsable.
      return tx.cashRegister.update({
        where: {
          id: currentRegister.id,
        },
        data: {
          closedById: userId,
          closingAmount,
          expectedCash,
          difference,
          closedAt: new Date(),
        },
        include: {
          openedBy: {
            select: {
              id: true,
              email: true,
            },
          },
          closedBy: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      });
    });
  }

  async findAll() {
    return this.prisma.cashRegister.findMany({
      orderBy: {
        openedAt: 'desc',
      },
      include: {
        openedBy: {
          select: {
            id: true,
            email: true,
          },
        },
        closedBy: {
          select: {
            id: true,
            email: true,
          },
        },
        _count: {
          select: {
            sales: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const cashRegister = await this.prisma.cashRegister.findUnique({
      where: { id },
      include: {
        openedBy: {
          select: {
            id: true,
            email: true,
          },
        },
        closedBy: {
          select: {
            id: true,
            email: true,
          },
        },
        sales: {
          orderBy: {
            createdAt: 'desc',
          },
          select: {
            id: true,
            total: true,
            paymentMethod: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!cashRegister) {
      throw new NotFoundException(
        'No se encontró el registro de caja',
      );
    }

    return cashRegister;
  }
}
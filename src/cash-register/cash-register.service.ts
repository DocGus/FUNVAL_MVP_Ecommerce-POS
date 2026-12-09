import {
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { OpenCashRegisterDto } from './dto/open-cash-register.dto';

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
}
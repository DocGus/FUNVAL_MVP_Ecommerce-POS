import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(categoryId?: string, isInternal = false) {
    const products = await this.prisma.product.findMany({
      where: {
        ...(isInternal ? {} : { isActive: true }),
        ...(categoryId ? { categoryId } : {}),
      },
      orderBy: {
        name: 'asc',
      },
    });

    return products.map((product) =>
      this.formatProduct(product, isInternal),
    );
  }

  async findOne(id: string, isInternal = false) {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        ...(isInternal ? {} : { isActive: true }),
      },
    });

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

    return this.formatProduct(product, isInternal);
  }

  async create(dto: CreateProductDto) {
    await this.ensureCategoryExists(dto.categoryId);

    return this.prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description,
        categoryId: dto.categoryId,
        acquisitionCost: dto.acquisitionCost,
        salePrice: dto.salePrice,
        stock: dto.stock,
      },
    });
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

    if (dto.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }

    try {
      return await this.prisma.product.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.description !== undefined && {
            description: dto.description,
          }),
          ...(dto.categoryId !== undefined && {
            categoryId: dto.categoryId,
          }),
          ...(dto.acquisitionCost !== undefined && {
            acquisitionCost: dto.acquisitionCost,
          }),
          ...(dto.salePrice !== undefined && {
            salePrice: dto.salePrice,
          }),
          ...(dto.stock !== undefined && { stock: dto.stock }),
          ...(dto.isActive !== undefined && {
            isActive: dto.isActive,
          }),
        },
      });
    } catch (error) {
      if (this.isPrismaError(error, 'P2003')) {
        throw new BadRequestException('La categoría indicada no es válida');
      }

      if (this.isPrismaError(error, 'P2025')) {
        throw new NotFoundException('Producto no encontrado');
      }

      throw error;
    }
  }

  private async ensureCategoryExists(categoryId: string): Promise<void> {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestException('La categoría indicada no existe');
    }
  }

  private formatProduct<T extends { acquisitionCost: unknown }>(
    product: T,
    isInternal: boolean,
  ) {
    if (isInternal) {
      return product;
    }

    const { acquisitionCost, ...publicProduct } = product;
    void acquisitionCost;

    return publicProduct;
  }

  private isPrismaError(
    error: unknown,
    code: string,
  ): error is { code: string } {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }
}

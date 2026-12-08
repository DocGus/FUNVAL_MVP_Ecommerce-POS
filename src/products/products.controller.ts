import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { FindProductsQueryDto } from './dto/find-products-query.dto';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

interface RequestWithUser extends Request {
  user?: {
    sub: string;
    email: string;
    role: 'ADMIN' | 'CASHIER' | 'CUSTOMER';
  };
}

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Consultar catálogo de productos',
    description:
      'Público: productos activos sin costo de adquisición. ADMIN y CASHIER: todos los productos y costo de adquisición.',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    description: 'Filtrar por identificador UUID de categoría',
  })
  findAll(
    @Query() query: FindProductsQueryDto,
    @Req() request: RequestWithUser,
  ) {
    const role = request.user?.role;
    const isInternal = role === 'ADMIN' || role === 'CASHIER';

    return this.productsService.findAll(
      query.categoryId,
      isInternal,
    );
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Consultar detalle de un producto',
    description:
      'Los usuarios internos autorizados también reciben el costo de adquisición.',
  })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: RequestWithUser,
  ) {
    const role = request.user?.role;
    const isInternal = role === 'ADMIN' || role === 'CASHIER';

    return this.productsService.findOne(id, isInternal);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear producto (solo ADMIN)' })
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar o desactivar producto (solo ADMIN)',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.update(id, dto);
  }
}

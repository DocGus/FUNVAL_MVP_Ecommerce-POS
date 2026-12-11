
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
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiParam,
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
import { ProductResponseDto } from './dto/responses/product-response.dto';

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
      'Endpoint de acceso público. Devuelve productos activos sin costo de adquisición. Si se autentica un usuario ADMIN o CASHIER, devuelve todos los productos y su costo de adquisición.',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    description: 'Filtrar por identificador UUID de categoría',
  })
  @ApiOkResponse({ description: 'Listado de productos obtenido correctamente.', type: ProductResponseDto, isArray: true })
  @ApiBadRequestResponse({ description: 'El filtro categoryId no tiene un formato válido.' })
  @ApiUnauthorizedResponse({ description: 'Token inválido, si se proporciona autenticación.' })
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
      'Consulta pública del producto. Los usuarios ADMIN y CASHIER autenticados también reciben el costo de adquisición.',
  })
  @ApiParam({ name: 'id', description: 'UUID del producto', format: 'uuid' })
  @ApiOkResponse({ description: 'Producto encontrado.', type: ProductResponseDto })
  @ApiBadRequestResponse({ description: 'El identificador no es un UUID válido.' })
  @ApiNotFoundResponse({ description: 'Producto no encontrado.' })
  @ApiUnauthorizedResponse({ description: 'Token inválido, si se proporciona autenticación.' })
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
  @ApiBody({ type: CreateProductDto })
  @ApiCreatedResponse({ description: 'Producto creado correctamente.', type: ProductResponseDto })
  @ApiBadRequestResponse({ description: 'Datos del producto inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Solo ADMIN puede crear productos.' })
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
  @ApiBody({ type: UpdateProductDto })
  @ApiParam({ name: 'id', description: 'UUID del producto', format: 'uuid' })
  @ApiOkResponse({ description: 'Producto actualizado correctamente.', type: ProductResponseDto })
  @ApiBadRequestResponse({ description: 'Datos inválidos o identificador incorrecto.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Solo ADMIN puede actualizar productos.' })
  @ApiNotFoundResponse({ description: 'Producto no encontrado.' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.update(id, dto);
  }
}

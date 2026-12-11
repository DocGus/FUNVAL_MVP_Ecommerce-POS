
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiBody,
} from '@nestjs/swagger';

import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateManualOrderDto } from './dto/create-manual-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles('CUSTOMER')
  @ApiOperation({
    summary: 'Crear pedido en línea',
    description:
      'Permite a un CUSTOMER crear un pedido utilizando una dirección propia. El sistema calcula los precios y totales y reserva el inventario.',
  })
  @ApiBody({ type: CreateOrderDto })
  @ApiCreatedResponse({ description: 'Pedido creado correctamente.' })
  @ApiBadRequestResponse({ description: 'Datos inválidos o productos no disponibles.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene el rol CUSTOMER o la dirección no le pertenece.' })
  @ApiNotFoundResponse({ description: 'Dirección o producto no encontrado.' })
  @ApiConflictResponse({ description: 'No hay stock suficiente para reservar el pedido.' })
  createOnline(
    @Req() req: any,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.createOnline(req.user.sub, dto);
  }

  @Post('manual')
  @Roles('ADMIN', 'CASHIER')
  @ApiOperation({
    summary: 'Crear pedido manual',
    description: 'Permite a ADMIN o CASHIER registrar un pedido manual.',
  })
  @ApiBody({ type: CreateManualOrderDto })
  @ApiCreatedResponse({ description: 'Pedido manual creado correctamente.' })
  @ApiBadRequestResponse({ description: 'Datos inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene permisos para crear pedidos manuales.' })
  @ApiNotFoundResponse({ description: 'Producto o recurso relacionado no encontrado.' })
  @ApiConflictResponse({ description: 'No hay stock suficiente.' })
  createManual(
    @Req() req: any,
    @Body() dto: CreateManualOrderDto,
  ) {
    return this.ordersService.createManual(req.user, dto);
  }

  @Get()
  @Roles('ADMIN', 'CASHIER', 'CUSTOMER')
  @ApiOperation({
    summary: 'Consultar pedidos',
    description:
      'ADMIN y CASHIER consultan los pedidos disponibles; CUSTOMER consulta únicamente sus propios pedidos.',
  })
  @ApiOkResponse({ description: 'Listado de pedidos obtenido correctamente.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Rol no autorizado.' })
  findAll(@Req() req: any) {
    return this.ordersService.findAll(req.user);
  }

  @Get(':id')
  @Roles('ADMIN', 'CASHIER', 'CUSTOMER')
  @ApiOperation({
    summary: 'Consultar un pedido',
    description:
      'Obtiene el detalle de un pedido. CUSTOMER solo puede consultar sus propios pedidos.',
  })
  @ApiParam({ name: 'id', description: 'UUID del pedido', format: 'uuid' })
  @ApiOkResponse({ description: 'Pedido encontrado.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene acceso a este pedido.' })
  @ApiNotFoundResponse({ description: 'Pedido no encontrado.' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
  ) {
    return this.ordersService.findOne(id, req.user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'CASHIER')
  @ApiOperation({
    summary: 'Actualizar estado de un pedido',
    description:
      'Permite a ADMIN o CASHIER actualizar un pedido conforme a las transiciones de estado permitidas por las reglas de negocio.',
  })
  @ApiParam({ name: 'id', description: 'UUID del pedido', format: 'uuid' })
  @ApiBody({ type: UpdateOrderDto })
  @ApiOkResponse({ description: 'Pedido actualizado correctamente.' })
  @ApiBadRequestResponse({ description: 'Transición de estado o datos inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene permisos para actualizar este pedido.' })
  @ApiNotFoundResponse({ description: 'Pedido no encontrado.' })
  @ApiConflictResponse({ description: 'La operación no es válida para el estado actual del pedido.' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
    @Body() dto: UpdateOrderDto,
  ) {
    return this.ordersService.update(id, req.user, dto);
  }
}

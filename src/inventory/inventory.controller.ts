
import {
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { InventoryService } from './inventory.service';
import { CreateInventoryEntryDto } from './dto/create-inventory-entry.dto';
import { InventoryEntryResponseDto } from './dto/responses/inventory-entry-response.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Inventory')
@ApiBearerAuth()
@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
  ) {}

  @Post('entries')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Registrar entrada de existencias (solo ADMIN)',
    description:
      'Incrementa el stock físico de un producto existente. No modifica las reservas activas ni registra un historial de movimientos.',
  })
  @ApiBody({ type: CreateInventoryEntryDto })
  @ApiCreatedResponse({
    description: 'Entrada registrada y existencias actualizadas.',
    type: InventoryEntryResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'El UUID del producto o la cantidad no son válidos.',
  })
  @ApiUnauthorizedResponse({
    description: 'Token ausente o inválido.',
  })
  @ApiForbiddenResponse({
    description: 'Solo ADMIN puede registrar entradas de inventario.',
  })
  @ApiNotFoundResponse({
    description: 'Producto no encontrado.',
  })
  addStock(@Body() dto: CreateInventoryEntryDto) {
    return this.inventoryService.addStock(
      dto.productId,
      dto.quantity,
    );
  }
}

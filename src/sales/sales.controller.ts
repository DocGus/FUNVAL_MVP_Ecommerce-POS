
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesService } from './sales.service';

interface AuthenticatedRequest {
  user: {
    sub: string;
  };
}

@ApiTags('POS Sales')
@ApiBearerAuth()
@Controller('pos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'CASHIER')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post('sales')
  @ApiOperation({ summary: 'Registrar una venta presencial' })
  @ApiBody({ type: CreateSaleDto })
  @ApiCreatedResponse({ description: 'Venta POS registrada correctamente.' })
  @ApiBadRequestResponse({ description: 'Datos de la venta inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Se requiere rol ADMIN o CASHIER.' })
  @ApiNotFoundResponse({ description: 'Producto no encontrado.' })
  @ApiConflictResponse({
    description: 'No existe una caja abierta o no hay stock disponible suficiente.',
  })
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateSaleDto,
  ) {
    return this.salesService.create(
      request.user.sub,
      dto,
    );
  }

  @Get('sales')
  @ApiOperation({ summary: 'Consultar historial de ventas POS' })
  @ApiOkResponse({ description: 'Historial de ventas obtenido correctamente.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Se requiere rol ADMIN o CASHIER.' })
  findAll() {
    return this.salesService.findAll();
  }
}

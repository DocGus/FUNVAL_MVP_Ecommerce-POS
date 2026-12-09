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
  ApiOperation,
  ApiTags,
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
  findAll() {
    return this.salesService.findAll();
  }
}

import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateManualOrderDto } from './dto/create-manual-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles('CUSTOMER')
  createOnline(
    @Req() req: any,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.createOnline(req.user.sub, dto);
  }

  @Post('manual')
  @Roles('ADMIN', 'CASHIER')
  createManual(
    @Req() req: any,
    @Body() dto: CreateManualOrderDto,
  ) {
    return this.ordersService.createManual(req.user, dto);
  }

  @Get()
  @Roles('ADMIN', 'CASHIER', 'CUSTOMER')
  findAll(@Req() req: any) {
    return this.ordersService.findAll(req.user);
  }

  @Get(':id')
  @Roles('ADMIN', 'CASHIER', 'CUSTOMER')
  findOne(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.ordersService.findOne(id, req.user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'CASHIER')
  update(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: UpdateOrderDto,
  ) {
    return this.ordersService.update(id, req.user, dto);
  }
}

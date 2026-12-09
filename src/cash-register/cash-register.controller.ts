import {
  Body,
  Controller,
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
import { OpenCashRegisterDto } from './dto/open-cash-register.dto';
import { CashRegisterService } from './cash-register.service';

interface AuthenticatedRequest {
  user: {
    sub: string;
  };
}

@ApiTags('Cash Register')
@ApiBearerAuth()
@Controller('cash-register')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CashRegisterController {
  constructor(
    private readonly cashRegisterService: CashRegisterService,
  ) {}

  @Post('open')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Abrir la caja global' })
  open(
    @Req() request: AuthenticatedRequest,
    @Body() dto: OpenCashRegisterDto,
  ) {
    return this.cashRegisterService.open(
      request.user.sub,
      dto,
    );
  }
}
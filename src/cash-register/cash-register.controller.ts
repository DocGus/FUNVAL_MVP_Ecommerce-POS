
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

import { OpenCashRegisterDto } from './dto/open-cash-register.dto';
import { CloseCashRegisterDto } from './dto/close-cash-register.dto';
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
  @ApiOperation({
    summary: 'Abrir la caja global',
    description:
      'Registra la apertura de la única caja global permitida, indicando el efectivo inicial.',
  })
  @ApiBody({ type: OpenCashRegisterDto })
  @ApiCreatedResponse({ description: 'Caja abierta correctamente.' })
  @ApiBadRequestResponse({ description: 'Monto inicial inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Solo ADMIN puede abrir la caja.' })
  @ApiConflictResponse({ description: 'Ya existe una caja abierta.' })
  open(
    @Req() request: AuthenticatedRequest,
    @Body() dto: OpenCashRegisterDto,
  ) {
    return this.cashRegisterService.open(
      request.user.sub,
      dto,
    );
  }

  @Post('close')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Cerrar la caja y realizar la conciliación de efectivo',
    description:
      'Registra el efectivo contado. El sistema calcula el efectivo esperado sumando el monto inicial y las ventas POS pagadas en efectivo; la diferencia es el efectivo contado menos el esperado.',
  })
  @ApiBody({ type: CloseCashRegisterDto })
  @ApiCreatedResponse({ description: 'Caja cerrada y conciliación registrada.' })
  @ApiBadRequestResponse({ description: 'Monto de cierre inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Solo ADMIN puede cerrar la caja.' })
  @ApiConflictResponse({ description: 'No existe una caja abierta para cerrar.' })
  close(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CloseCashRegisterDto,
  ) {
    return this.cashRegisterService.close(
      request.user.sub,
      dto,
    );
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Consultar el historial de cajas',
  })
  @ApiOkResponse({ description: 'Historial de cajas obtenido correctamente.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Solo ADMIN puede consultar el historial.' })
  findAll() {
    return this.cashRegisterService.findAll();
  }

  @Get(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Consultar el detalle de una caja',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del registro de caja',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Detalle de caja obtenido correctamente.' })
  @ApiBadRequestResponse({ description: 'El identificador no es un UUID válido.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Solo ADMIN puede consultar el detalle.' })
  @ApiNotFoundResponse({ description: 'Registro de caja no encontrado.' })
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.cashRegisterService.findOne(id);
  }
}

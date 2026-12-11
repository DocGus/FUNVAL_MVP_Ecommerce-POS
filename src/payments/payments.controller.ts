
import {
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PaymentCheckoutResponseDto } from './dto/responses/payment-checkout-response.dto';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
  ) {}

  @Post(':id/payments')
  @Roles('CUSTOMER')
  @ApiOperation({
    summary: 'Iniciar pago de un pedido',
    description:
      'Crea o reutiliza un intento de pago MockPay para un pedido en línea pendiente del CUSTOMER autenticado. Devuelve los datos del checkout.',
  })
  @ApiParam({ name: 'id', description: 'UUID del pedido', format: 'uuid' })
  @ApiCreatedResponse({ description: 'Intento de pago creado o reutilizado correctamente.', type: PaymentCheckoutResponseDto })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El pedido no pertenece al CUSTOMER autenticado.' })
  @ApiNotFoundResponse({ description: 'Pedido no encontrado.' })
  @ApiConflictResponse({
    description:
      'El pedido no está en un estado válido, sus reservas no están activas o el intento anterior requiere reconciliación.',
  })
  createCheckout(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
  ) {
    return this.paymentsService.createCheckout(
      id,
      req.user.sub,
    );
  }
}

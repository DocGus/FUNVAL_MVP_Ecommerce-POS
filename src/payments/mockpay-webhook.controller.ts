
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { PaymentsService } from './payments.service';
import { MockPayWebhookDto } from './dto/mockpay-webhook.dto';

@ApiTags('Payments Webhook')
@Controller('payments/mockpay')
export class MockPayWebhookController {
  constructor(
    private readonly paymentsService: PaymentsService,
  ) {}

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Recibir notificación de MockPay',
    description:
      'Endpoint receptor de eventos de pago enviados por MockPay. Valida la información del evento y actualiza el pago y el pedido según las reglas de negocio. Actualmente no implementa autenticación criptográfica del origen del webhook.',
  })
  @ApiOkResponse({ description: 'Evento recibido y procesado.' })
  @ApiBadRequestResponse({ description: 'Estructura o datos del evento inválidos.' })
  async handleWebhook(
    @Body() dto: MockPayWebhookDto,
  ) {
    return this.paymentsService.handleMockPayWebhook(dto);
  }
}

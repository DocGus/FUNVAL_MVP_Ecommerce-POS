
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiBody,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';

import { PaymentsService } from './payments.service';
import { MockPayWebhookDto } from './dto/mockpay-webhook.dto';
import { MockPayWebhookResponseDto } from './dto/responses/mockpay-webhook-response.dto';

@ApiTags('Payments Webhook')
@Controller('payments/mockpay')
export class MockPayWebhookController {
  private readonly logger = new Logger(MockPayWebhookController.name);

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
  @ApiBody({ type: MockPayWebhookDto })
  @ApiOkResponse({ description: 'Evento recibido y procesado.', type: MockPayWebhookResponseDto })
  @ApiBadRequestResponse({ description: 'Estructura o datos del evento inválidos.' })
  @ApiNotFoundResponse({ description: 'No existe un pago MockPay asociado a la transacción.' })
  async handleWebhook(
    @Body() dto: MockPayWebhookDto,
  ) {
    this.logger.log(
      `Webhook recibido: event=${dto.event}, status=${dto.status}, transactionId=${dto.id}`,
    );

    return this.paymentsService.handleMockPayWebhook(dto);
  }
}

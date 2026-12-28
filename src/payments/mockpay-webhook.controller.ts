
import {
  ArgumentsHost,
  BadRequestException,
  Body,
  Catch,
  Controller,
  ExceptionFilter,
  HttpException,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  UseFilters,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiBody,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { PaymentsService } from './payments.service';
import { MockPayWebhookDto } from './dto/mockpay-webhook.dto';
import { MockPayWebhookResponseDto } from './dto/responses/mockpay-webhook-response.dto';

interface CorrelatedRequest {
  correlationId?: string;
}

@Catch()
class MockPayWebhookExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(
    MockPayWebhookExceptionFilter.name,
  );

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<CorrelatedRequest>();
    const response = http.getResponse<Response>();
    const correlationId = request.correlationId ?? 'missing';

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    let responseBody: unknown;

    if (isHttpException) {
      const exceptionResponse = exception.getResponse();

      responseBody =
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
          ? exceptionResponse
          : {
              statusCode: status,
              message: exceptionResponse,
            };
    } else {
      responseBody = {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
      };
    }

    const bodyMessage =
      typeof responseBody === 'object' &&
      responseBody !== null &&
      'message' in responseBody
        ? (responseBody as { message?: unknown }).message
        : undefined;

    const isDtoValidationRejection =
      exception instanceof BadRequestException &&
      Array.isArray(bodyMessage);

    const exceptionName =
      exception instanceof Error
        ? exception.name
        : 'UnknownException';

    const safeReason =
      exception instanceof HttpException &&
      typeof bodyMessage === 'string'
        ? bodyMessage
        : undefined;
    const validationMessages = isDtoValidationRejection
      ? ` validationMessages=${JSON.stringify(bodyMessage)}`
      : '';

    const logLine =
      `event=${isDtoValidationRejection ? 'webhook.dto_rejected' : 'webhook.exception'} ` +
      `correlationId=${correlationId} status=${status} exception=${exceptionName}` +
      (safeReason ? ` reason=${JSON.stringify(safeReason)}` : '') +
      validationMessages;

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(logLine);
    } else {
      this.logger.warn(logLine);
    }

    response.status(status).json(responseBody);
  }
}

@ApiTags('Payments Webhook')
@Controller('payments/mockpay')
@UseFilters(MockPayWebhookExceptionFilter)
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
    @Req() request: CorrelatedRequest,
  ) {
    const correlationId = request.correlationId ?? 'missing';

    this.logger.log(
      `event=webhook.dto_accepted correlationId=${correlationId} eventType=${dto.event} paymentStatus=${dto.status} transactionId=${dto.id}`,
    );

    const result = await this.paymentsService.handleMockPayWebhook(dto);

    this.logger.log(
      `event=webhook.processed correlationId=${correlationId} result=${JSON.stringify(result)}`,
    );

    return result;
  }
}

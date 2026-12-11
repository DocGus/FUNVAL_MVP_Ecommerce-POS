
import {
  BadGatewayException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  CheckoutResult,
  CreateCheckoutInput,
  PaymentProviderAdapter,
} from './payment-provider.interface';

interface MockPayCreateResponse {
  id_transaccion?: string;
  id_transaction?: string;
  transaction_id?: string;
  transactionId?: string;
  id?: string;
  checkout_url?: string;
  checkoutUrl?: string;
}

@Injectable()
export class MockPayAdapter implements PaymentProviderAdapter {
  private readonly logger = new Logger(MockPayAdapter.name);

  constructor(private readonly config: ConfigService) {}

  async createCheckout(
    input: CreateCheckoutInput,
  ): Promise<CheckoutResult> {
    const baseUrl = this.config
      .getOrThrow<string>('MOCKPAY_BASE_URL')
      .replace(/\/+$/, '');

    const secretKey =
      this.config.getOrThrow<string>('MOCKPAY_SECRET_KEY');

    let response: Response;

    try {
      response = await fetch(`${baseUrl}/api/v1/payments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          amount: input.amount,
          currency: input.currency,
          metadata: {
            order_id: input.orderId,
          },
        }),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      this.logger.error(
        'No se pudo obtener respuesta de MockPay al crear el checkout.',
      );

      throw new BadGatewayException(
        'No fue posible confirmar la respuesta de MockPay. El resultado de la solicitud es incierto.',
      );
    }

    if (!response.ok) {
      this.logger.error(
        `MockPay rechazó la solicitud. HTTP ${response.status}.`,
      );

      throw new BadGatewayException(
        'MockPay no pudo crear la intención de pago.',
      );
    }

    let data: MockPayCreateResponse;

    try {
      data = (await response.json()) as MockPayCreateResponse;
    } catch {
      this.logger.error(
        'MockPay devolvió una respuesta que no contiene JSON válido.',
      );

      throw new BadGatewayException(
        'MockPay devolvió una respuesta inválida.',
      );
    }

    const transactionId =
      data.id_transaccion ??
      data.id_transaction ??
      data.transaction_id ??
      data.transactionId ??
      data.id;

    const rawCheckoutUrl =
      data.checkout_url ?? data.checkoutUrl;

    if (
      typeof transactionId !== 'string' ||
      !transactionId.trim() ||
      typeof rawCheckoutUrl !== 'string' ||
      !rawCheckoutUrl.trim()
    ) {
      this.logger.error(
        `Estructura de respuesta inesperada de MockPay. Campos recibidos: ${Object.keys(data).join(', ') || 'ninguno'}.`,
      );

      throw new BadGatewayException(
        'La respuesta de MockPay no contiene los datos de checkout esperados. Revisa los registros del servidor.',
      );
    }

    let checkoutUrl: URL;

    try {
      checkoutUrl = new URL(rawCheckoutUrl);
    } catch {
      throw new BadGatewayException(
        'MockPay devolvió una URL de checkout inválida.',
      );
    }

    if (!['http:', 'https:'].includes(checkoutUrl.protocol)) {
      throw new BadGatewayException(
        'MockPay devolvió un protocolo de checkout no permitido.',
      );
    }

    return {
      transactionId: transactionId.trim(),
      checkoutUrl: checkoutUrl.toString(),
    };
  }
}

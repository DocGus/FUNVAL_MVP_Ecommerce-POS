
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
  id_transaction: string;
  checkout_url: string;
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
      throw new BadGatewayException(
        'MockPay devolvió una respuesta inválida.',
      );
    }

    if (
      typeof data.id_transaction !== 'string' ||
      !data.id_transaction.trim() ||
      typeof data.checkout_url !== 'string' ||
      !data.checkout_url.trim()
    ) {
      throw new BadGatewayException(
        'La respuesta de MockPay no contiene los datos de checkout esperados.',
      );
    }

    let checkoutUrl: URL;

    try {
      checkoutUrl = new URL(data.checkout_url);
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
      transactionId: data.id_transaction,
      checkoutUrl: checkoutUrl.toString(),
    };
  }
}

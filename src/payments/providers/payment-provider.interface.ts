
export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export interface CreateCheckoutInput {
  amount: number;
  currency: string;
  orderId: string;
}

export interface CheckoutResult {
  transactionId: string;
  checkoutUrl: string;
}

export interface PaymentProviderAdapter {
  createCheckout(
    input: CreateCheckoutInput,
  ): Promise<CheckoutResult>;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PaymentCheckoutResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', format: 'uuid' })
  paymentId!: string;

  @ApiProperty({ enum: ['PENDING', 'SUCCEEDED', 'FAILED'], example: 'PENDING' })
  status!: string;

  @ApiProperty({ example: '650.00' })
  amount!: string;

  @ApiProperty({ example: 'USD' })
  currency!: string;

  @ApiPropertyOptional({ example: 'https://mockpay.example/checkout/abc123', nullable: true })
  checkoutUrl!: string | null;

  @ApiProperty({ example: false, description: 'Indica si se reutilizó un intento pendiente existente.' })
  reused!: boolean;
}

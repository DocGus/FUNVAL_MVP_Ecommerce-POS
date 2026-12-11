import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MockPayWebhookResponseDto {
  @ApiProperty({ example: true })
  processed!: boolean;

  @ApiPropertyOptional({ example: false })
  duplicate?: boolean;

  @ApiPropertyOptional({ example: false })
  requiresReview?: boolean;

  @ApiPropertyOptional({ example: 'La notificación ya había sido procesada' })
  message?: string;

  @ApiProperty({ enum: ['PENDING', 'SUCCEEDED', 'FAILED'], example: 'SUCCEEDED' })
  paymentStatus!: string;

  @ApiProperty({ enum: ['PENDING', 'PAID', 'SHIPPING', 'DELIVERED', 'CANCELLED'], example: 'PAID' })
  orderStatus!: string;
}

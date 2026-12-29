
import {
  IsIn,
  IsISO8601,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MockPayMetadataDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  @IsUUID()
  order_id: string;
}

export class MockPayWebhookDto {
  @ApiProperty({
    enum: ['payment.succeeded', 'payment.failed'],
    example: 'payment.succeeded',
  })
  @IsIn(['payment.succeeded', 'payment.failed'])
  event: 'payment.succeeded' | 'payment.failed';

  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
    description: 'Identificador de la transacción en MockPay.',
  })
  @IsUUID()
  id: string;

  @ApiProperty({ example: 650.00, minimum: 0.01 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @ApiProperty({ example: 'USD' })
  @IsString()
  currency: string;

  @ApiProperty({
    enum: ['SUCCEEDED', 'FAILED'],
    example: 'SUCCEEDED',
  })
  @IsIn(['SUCCEEDED', 'FAILED'])
  status: 'SUCCEEDED' | 'FAILED';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  card_brand?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  last4?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customer_phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customer_address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customer_zip?: string;

  @ApiPropertyOptional({
    example: null,
    nullable: true,
    description: 'Motivo del fallo. Es null cuando el pago tiene éxito.',
  })
  @IsOptional()
  @IsString()
  failure_reason?: string | null;

  @ApiProperty({
    type: MockPayMetadataDto,
    example: {
      order_id: '550e8400-e29b-41d4-a716-446655440000',
    },
  })
  @IsObject()
  @ValidateNested()
  @Type(() => MockPayMetadataDto)
  metadata: MockPayMetadataDto;

  @ApiProperty({
    example: '2026-12-11T18:30:00.000Z',
    format: 'date-time',
  })
  @IsISO8601()
  created_at: string;
}

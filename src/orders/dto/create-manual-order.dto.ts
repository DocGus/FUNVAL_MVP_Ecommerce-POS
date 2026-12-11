
import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ArrayMinSize,
  ValidateIf,
  ValidateNested,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '../../generated/prisma/client';
import { OrderItemDto } from './create-order.dto';

export class CreateManualOrderDto {
  @ApiProperty({ example: 'Ana Pérez' })
  @IsString()
  recipient: string;

  @ApiProperty({ example: '+52 5555555555' })
  @IsString()
  phone: string;

  @ApiProperty({ example: 'Av. Reforma 100, CDMX' })
  @IsString()
  deliveryAddress: string;

  @ApiPropertyOptional({ example: 'Entregar por la tarde' })
  @IsOptional()
  @IsString()
  deliveryReferences?: string;

  @ApiProperty({ enum: ['PENDING', 'PAID'], example: 'PENDING' })
  @IsIn(['PENDING', 'PAID'])
  paymentCondition: 'PENDING' | 'PAID';

  @ApiPropertyOptional({ enum: PaymentMethod, example: PaymentMethod.CASH, description: 'Obligatorio cuando paymentCondition es PAID.' })
  @ValidateIf((dto) => dto.paymentCondition === 'PAID')
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ example: 'POS-2026-0001' })
  @IsOptional()
  @IsString()
  externalReference?: string;

  @ApiProperty({ type: [OrderItemDto], example: [{ productId: '550e8400-e29b-41d4-a716-446655440000', quantity: 1 }] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}

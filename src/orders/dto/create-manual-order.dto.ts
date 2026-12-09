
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
import { PaymentMethod } from '../../generated/prisma/client';
import { OrderItemDto } from './create-order.dto';

export class CreateManualOrderDto {
  @IsString()
  recipient: string;

  @IsString()
  phone: string;

  @IsString()
  deliveryAddress: string;

  @IsOptional()
  @IsString()
  deliveryReferences?: string;

  @IsIn(['PENDING', 'PAID'])
  paymentCondition: 'PENDING' | 'PAID';

  @ValidateIf((dto) => dto.paymentCondition === 'PAID')
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsString()
  externalReference?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}

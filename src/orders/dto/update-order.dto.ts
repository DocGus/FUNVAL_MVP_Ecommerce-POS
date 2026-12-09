
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OrderStatus, PaymentMethod } from '../../generated/prisma/client';

export class UpdateOrderDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsString()
  externalReference?: string;
}

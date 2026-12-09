import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Min } from 'class-validator';

export class CloseCashRegisterDto {
  @ApiProperty({
    example: 1850.50,
    description: 'Efectivo contado físicamente al cerrar la caja',
    minimum: 0,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  closingAmount!: number;
}
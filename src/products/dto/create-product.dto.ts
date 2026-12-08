import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'Teclado mecánico' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({
    example: 'Teclado mecánico con iluminación',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: '00000000-0000-4000-8000-000000000000',
    description: 'Identificador UUID de la categoría',
  })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({
    example: 450.00,
    minimum: 0,
    description: 'Costo de adquisición',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  acquisitionCost!: number;

  @ApiProperty({
    example: 650.00,
    minimum: 0,
    description: 'Precio de venta',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  salePrice!: number;

  @ApiProperty({
    example: 20,
    minimum: 0,
    description: 'Existencia física inicial',
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock!: number;
}

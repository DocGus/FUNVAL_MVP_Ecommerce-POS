import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({
    example: 'Electrónica',
    description: 'Nombre de la categoría',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({
    example: 'Productos electrónicos y accesorios',
    description: 'Descripción opcional de la categoría',
  })
  @IsOptional()
  @IsString()
  description?: string;
}

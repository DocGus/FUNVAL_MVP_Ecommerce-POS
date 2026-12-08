import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

import { CreateProductDto } from './create-product.dto';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiPropertyOptional({
    example: false,
    description: 'Permite activar o desactivar el producto',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
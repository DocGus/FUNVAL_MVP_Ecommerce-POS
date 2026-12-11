import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Producto devuelto por el servicio después de incrementar su stock. */
export class InventoryEntryResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Teclado mecánico' })
  name!: string;

  @ApiPropertyOptional({ example: 'Teclado con iluminación.', nullable: true })
  description!: string | null;

  @ApiProperty({ example: '00000000-0000-4000-8000-000000000000', format: 'uuid' })
  categoryId!: string;

  @ApiProperty({ example: '450.00' })
  acquisitionCost!: string;

  @ApiProperty({ example: '650.00' })
  salePrice!: string;

  @ApiProperty({ example: 35 })
  stock!: number;

  @ApiProperty({ example: true })
  isActive!: boolean;
}

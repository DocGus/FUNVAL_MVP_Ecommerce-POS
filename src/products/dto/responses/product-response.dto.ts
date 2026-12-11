import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProductResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Teclado mecánico' })
  name!: string;

  @ApiPropertyOptional({ example: 'Teclado con iluminación.', nullable: true })
  description!: string | null;

  @ApiProperty({ example: '00000000-0000-4000-8000-000000000000', format: 'uuid' })
  categoryId!: string;

  @ApiPropertyOptional({ example: '450.00', description: 'Solo se incluye para ADMIN y CASHIER.' })
  acquisitionCost?: string;

  @ApiProperty({ example: '650.00' })
  salePrice!: string;

  @ApiPropertyOptional({ example: 20, description: 'Existencia física; solo se incluye para usuarios internos.' })
  stock?: number;

  @ApiPropertyOptional({ example: 18, description: 'Existencia disponible después de reservas activas. Se incluye en las consultas de catálogo.' })
  availableStock?: number;

  @ApiProperty({ example: true })
  isActive!: boolean;
}

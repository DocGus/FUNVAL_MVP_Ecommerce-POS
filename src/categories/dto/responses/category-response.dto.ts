import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CategoryResponseDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Identificador único de la categoría.',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    example: 'Electrónica',
    description: 'Nombre de la categoría.',
  })
  name!: string;

  @ApiPropertyOptional({
    example: 'Productos electrónicos y accesorios.',
    description: 'Descripción de la categoría.',
    nullable: true,
  })
  description!: string | null;
}
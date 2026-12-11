import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuthAddressResponseDto {
  @ApiProperty({
    description: 'Identificador único de la dirección.',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  id!: string;

  @ApiProperty({
    description: 'Nombre de la persona que recibirá el pedido.',
    example: 'Juan Pérez',
  })
  recipient!: string;

  @ApiProperty({
    description: 'Teléfono de contacto.',
    example: '+525512345678',
  })
  phone!: string;

  @ApiProperty({
    description: 'Dirección completa de entrega.',
    example: 'Av. Insurgentes Sur 123, Ciudad de México',
  })
  address!: string;

  @ApiPropertyOptional({
    description: 'Referencias adicionales del domicilio.',
    example: 'Casa de fachada blanca.',
    nullable: true,
  })
  addressReference?: string | null;
}

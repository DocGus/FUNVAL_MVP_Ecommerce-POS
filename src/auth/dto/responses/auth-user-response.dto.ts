import { ApiProperty } from '@nestjs/swagger';

export class AuthUserResponseDto {
  @ApiProperty({
    description: 'Identificador único del usuario.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id!: string;

  @ApiProperty({
    description: 'Correo electrónico del usuario.',
    example: 'juan.perez@example.com',
  })
  email!: string;

  @ApiProperty({
    description: 'Rol asignado al usuario.',
    example: 'CUSTOMER',
    enum: ['ADMIN', 'CASHIER', 'CUSTOMER'],
  })
  role!: string;
}

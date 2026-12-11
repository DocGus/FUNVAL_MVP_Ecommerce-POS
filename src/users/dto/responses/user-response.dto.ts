import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'cajero@example.com' })
  email!: string;

  @ApiProperty({ enum: ['ADMIN', 'CASHIER', 'CUSTOMER'], example: 'CASHIER' })
  role!: 'ADMIN' | 'CASHIER' | 'CUSTOMER';
}

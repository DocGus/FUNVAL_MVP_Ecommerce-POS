
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({
    example: 'cajero@example.com',
    description: 'Correo electrónico del usuario interno',
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'ClaveSegura123',
    description: 'Contraseña de 8 a 72 caracteres',
    minLength: 8,
    maxLength: 72,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @ApiProperty({
    enum: ['ADMIN', 'CASHIER'],
    example: 'CASHIER',
    description: 'Rol asignado al usuario interno',
  })
  @IsIn(['ADMIN', 'CASHIER'])
  role!: 'ADMIN' | 'CASHIER';
}

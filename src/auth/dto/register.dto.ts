import {
  IsArray,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateAddressDto } from './create-address.dto';

export class RegisterDto {
  @ApiProperty({
    description: 'Correo electrónico único del cliente.',
    example: 'juan.perez@example.com',
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: 'Contraseña del cliente. Debe contener entre 8 y 72 caracteres.',
    example: 'Cliente123!',
    minLength: 8,
    maxLength: 72,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @ApiPropertyOptional({
    description: 'Direcciones iniciales del cliente. Es opcional.',
    type: [CreateAddressDto],
    example: [
      {
        recipient: 'Juan Pérez',
        phone: '+525512345678',
        address: 'Av. Insurgentes Sur 123, Ciudad de México',
        addressReference: 'Casa de fachada blanca, junto a la farmacia.',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateAddressDto)
  addresses?: CreateAddressDto[];
}

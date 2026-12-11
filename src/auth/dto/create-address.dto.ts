import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateAddressDto {
  @ApiProperty({
    description: 'Nombre de la persona que recibirá el pedido.',
    example: 'Juan Pérez',
  })
  @IsString()
  @IsNotEmpty()
  recipient!: string;

  @ApiProperty({
    description: 'Teléfono de contacto del destinatario.',
    example: '+525512345678',
  })
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @ApiProperty({
    description: 'Dirección completa de entrega.',
    example: 'Av. Insurgentes Sur 123, Ciudad de México',
  })
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiPropertyOptional({
    description: 'Referencias adicionales para localizar el domicilio.',
    example: 'Casa de fachada blanca, junto a la farmacia.',
  })
  @IsOptional()
  @IsString()
  addressReference?: string;
}
import { ApiProperty } from '@nestjs/swagger';
import { AuthAddressResponseDto } from './auth-address-response.dto';
import { AuthUserResponseDto } from './auth-user-response.dto';

export class RegisterResponseDto extends AuthUserResponseDto {
  @ApiProperty({
    description: 'Direcciones iniciales creadas para el cliente.',
    type: [AuthAddressResponseDto],
    example: [],
  })
  addresses!: AuthAddressResponseDto[];
}

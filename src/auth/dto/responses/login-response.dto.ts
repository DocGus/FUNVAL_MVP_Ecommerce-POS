import { ApiProperty } from '@nestjs/swagger';
import { AuthUserResponseDto } from './auth-user-response.dto';

export class LoginResponseDto {
  @ApiProperty({
    description: 'Token JWT que debe enviarse como Bearer en rutas protegidas.',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken!: string;

  @ApiProperty({
    description: 'Datos públicos del usuario autenticado.',
    type: AuthUserResponseDto,
  })
  user!: AuthUserResponseDto;
}

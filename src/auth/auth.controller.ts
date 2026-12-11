import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterResponseDto } from './dto/responses/register-response.dto';
import { LoginResponseDto } from './dto/responses/login-response.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({
    summary: 'Registrar un nuevo cliente',
    description:
      'Registra un cliente con rol CUSTOMER y permite incluir direcciones iniciales opcionales. Nunca devuelve la contraseña ni su hash.',
  })
  @ApiCreatedResponse({
    description: 'Cliente registrado correctamente.',
    type: RegisterResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Los datos enviados no cumplen las validaciones.',
  })
  @ApiConflictResponse({
    description: 'El correo electrónico ya está registrado.',
  })
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar sesión y obtener JWT',
    description:
      'Verifica las credenciales y devuelve un token de acceso junto con los datos públicos del usuario.',
  })
  @ApiOkResponse({
    description: 'Autenticación correcta.',
    type: LoginResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Los datos enviados no cumplen las validaciones.',
  })
  @ApiUnauthorizedResponse({
    description: 'Correo electrónico o contraseña incorrectos.',
  })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }
}

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';

export function createGlobalValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

export function configureApp(
  app: INestApplication,
  configService: ConfigService,
): void {
  app.useGlobalPipes(createGlobalValidationPipe());

  const configuredOrigins = configService.get<string>('CORS_ORIGIN');
  const corsOrigins = configuredOrigins
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins?.length ? corsOrigins : false,
  });

  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('FUNVAL POS & E-commerce API')
    .setDescription('API REST académica para POS y E-commerce')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);

  // Indicador visual de identidad autenticada en Swagger UI.
  const swaggerIdentityScript = `
    (() => {
      const badgeId = 'swagger-auth-identity';

      function getAuthorizedToken() {
        try {
          const system = window.ui?.getSystem?.();
          const authorized = system?.authSelectors?.authorized?.();

          if (!authorized) return null;

          const data =
            typeof authorized.toJS === 'function'
              ? authorized.toJS()
              : authorized;

          let token = null;

          function search(value) {
            if (typeof value === 'string') {
              const candidate = value.replace(/^Bearer\\s+/i, '').trim();

              if (/^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+$/.test(candidate)) {
                token = candidate;
              }

              return;
            }

            if (value && typeof value === 'object') {
              Object.values(value).forEach(search);
            }
          }

          search(data);
          return token;
        } catch {
          return null;
        }
      }

      function decodePayload(token) {
        try {
          const payload = token.split('.')[1];
          const normalized = payload
            .replace(/-/g, '+')
            .replace(/_/g, '/');

          const decoded = atob(
            normalized + '='.repeat((4 - normalized.length % 4) % 4)
          );

          return JSON.parse(decoded);
        } catch {
          return null;
        }
      }

      function updateBadge() {
        let badge = document.getElementById(badgeId);

        if (!badge && document.body) {
          badge = document.createElement('div');
          badge.id = badgeId;

          badge.style.cssText = [
            'position:fixed',
            'top:12px',
            'right:20px',
            'z-index:99999',
            'display:none',
            'padding:10px 16px',
            'border-radius:8px',
            'background:#173b2b',
            'color:#ffffff',
            'font-family:Arial,sans-serif',
            'font-size:13px',
            'font-weight:600',
            'box-shadow:0 2px 8px rgba(0,0,0,.2)',
            'max-width:calc(100vw - 40px)',
            'overflow-wrap:anywhere'
          ].join(';');

          document.body.appendChild(badge);
        }

        if (!badge) return;

        const token = getAuthorizedToken();

        if (!token) {
          badge.style.display = 'none';
          return;
        }

        const payload = decodePayload(token);

        if (
          !payload ||
          typeof payload.email !== 'string' ||
          typeof payload.role !== 'string' ||
          (payload.exp && payload.exp * 1000 <= Date.now())
        ) {
          badge.style.display = 'none';
          return;
        }

        badge.textContent =
          '● Autorizado: ' + payload.email + ' · ' + payload.role;

        badge.style.display = 'block';
      }

      updateBadge();
      setInterval(updateBadge, 500);
    })();
  `;

  SwaggerModule.setup('docs', app, swaggerDocument, {
    customJsStr: swaggerIdentityScript,
  });
}

export async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Servir imágenes y archivos estáticos desde la carpeta public.
  app.useStaticAssets(join(process.cwd(), 'public'));

  const configService = app.get(ConfigService);

  configureApp(app, configService);

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port, '0.0.0.0');
}
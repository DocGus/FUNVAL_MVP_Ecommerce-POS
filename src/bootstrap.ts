import { randomUUID } from 'node:crypto';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { join } from 'path';
import { AppModule } from './app.module';

const webhookHttpLogger = new Logger('MockPayWebhookHttp');

function getJsonType(value: unknown): string {
  if (value === null) {
    return 'null';
  }

  if (Array.isArray(value)) {
    return 'array';
  }

  return typeof value;
}

function isJsonObject(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describeObjectPropertyTypes(
  value: Record<string, unknown>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(value).map(([name, propertyValue]) => [
      name,
      getJsonType(propertyValue),
    ]),
  );
}

function describeWebhookPayload(body: unknown): string {
  if (!isJsonObject(body)) {
    return JSON.stringify({ bodyType: getJsonType(body) });
  }

  const properties = Object.fromEntries(
    Object.entries(body).map(([name, value]) => {
      if (isJsonObject(value)) {
        return [name, {
          type: 'object',
          properties: describeObjectPropertyTypes(value),
        }];
      }

      if (Array.isArray(value)) {
        const objectItemProperties = value
          .filter(isJsonObject)
          .map(describeObjectPropertyTypes);

        return [name, {
          type: 'array',
          itemTypes: [...new Set(value.map(getJsonType))],
          ...(objectItemProperties.length > 0
            ? { objectItemProperties }
            : {}),
        }];
      }

      return [name, { type: getJsonType(value) }];
    }),
  );

  return JSON.stringify({ bodyType: 'object', properties });
}

function registerWebhookObservability(app: NestExpressApplication): void {
  app.use(
    (
      req: Request & { correlationId?: string },
      res: Response,
      next: NextFunction,
    ) => {
      if (
        req.method !== 'POST' ||
        req.path !== '/payments/mockpay/webhook'
      ) {
        next();
        return;
      }

      const incomingId = req.header('x-correlation-id');
      const correlationId =
        typeof incomingId === 'string' &&
        /^[A-Za-z0-9._:-]{1,100}$/.test(incomingId)
          ? incomingId
          : randomUUID();

      req.correlationId = correlationId;
      res.setHeader('X-Correlation-ID', correlationId);

      webhookHttpLogger.log(
        `event=webhook.http_received correlationId=${correlationId} method=${req.method} path=${req.path}`,
      );
      webhookHttpLogger.log(
        `event=webhook.payload_shape correlationId=${correlationId} shape=${describeWebhookPayload(req.body)}`,
      );

      res.on('finish', () => {
        webhookHttpLogger.log(
          `event=webhook.http_response correlationId=${correlationId} status=${res.statusCode}`,
        );
      });

      next();
    },
  );
}

export function createGlobalValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

export function configureApp(
  app: NestExpressApplication,
  configService: ConfigService,
): void {
  app.useBodyParser('json');
  registerWebhookObservability(app);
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

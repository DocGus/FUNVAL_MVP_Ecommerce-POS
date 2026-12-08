
type Environment = {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  MOCKPAY_BASE_URL: string;
  MOCKPAY_SECRET_KEY: string;
  MOCKPAY_CURRENCY: string;
  CORS_ORIGIN?: string;
};

export function validateEnvironment(
  config: Record<string, unknown>,
): Environment {
  const errors: string[] = [];

  const requiredVariables = [
    'NODE_ENV',
    'PORT',
    'DATABASE_URL',
    'JWT_SECRET',
    'MOCKPAY_BASE_URL',
    'MOCKPAY_SECRET_KEY',
    'MOCKPAY_CURRENCY',
  ];

  for (const variable of requiredVariables) {
    if (
      typeof config[variable] !== 'string' ||
      config[variable].trim() === ''
    ) {
      errors.push(`${variable} es obligatoria.`);
    }
  }

  const nodeEnv = config.NODE_ENV;
  if (
    typeof nodeEnv === 'string' &&
    !['development', 'test', 'production'].includes(nodeEnv)
  ) {
    errors.push('NODE_ENV debe ser development, test o production.');
  }

  const port = Number(config.PORT);
  if (
    config.PORT !== undefined &&
    config.PORT !== '' &&
    (!Number.isInteger(port) || port < 1 || port > 65535)
  ) {
    errors.push('PORT debe ser un entero entre 1 y 65535.');
  }

  const databaseUrl = config.DATABASE_URL;
  if (typeof databaseUrl === 'string' && databaseUrl.trim() !== '') {
    try {
      const url = new URL(databaseUrl);
      if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
        errors.push('DATABASE_URL debe utilizar el protocolo PostgreSQL.');
      }
    } catch {
      errors.push('DATABASE_URL no tiene un formato de URL válido.');
    }
  }

  const jwtSecret = config.JWT_SECRET;
  if (typeof jwtSecret === 'string' && jwtSecret.length < 32) {
    errors.push('JWT_SECRET debe contener al menos 32 caracteres.');
  }

  const mockpayUrl = config.MOCKPAY_BASE_URL;
  if (typeof mockpayUrl === 'string' && mockpayUrl.trim() !== '') {
    try {
      const url = new URL(mockpayUrl);
      if (!['http:', 'https:'].includes(url.protocol)) {
        errors.push('MOCKPAY_BASE_URL debe utilizar HTTP o HTTPS.');
      }
    } catch {
      errors.push('MOCKPAY_BASE_URL no tiene un formato de URL válido.');
    }
  }
const mockpaySecret = config.MOCKPAY_SECRET_KEY;

if (
  nodeEnv === 'production' &&
  typeof mockpaySecret === 'string' &&
  mockpaySecret.startsWith('sk_sandbox_replace')
) {
  errors.push(
    'MOCKPAY_SECRET_KEY debe contener una credencial real en producción.',
  );
}
  const currency = config.MOCKPAY_CURRENCY;
  if (
    typeof currency === 'string' &&
    !/^[A-Z]{3}$/.test(currency)
  ) {
    errors.push('MOCKPAY_CURRENCY debe ser un código de tres letras mayúsculas.');
  }

  if (errors.length > 0) {
    throw new Error(
      `Configuración de entorno inválida:\n- ${errors.join('\n- ')}`,
    );
  }

  return {
    NODE_ENV: nodeEnv as Environment['NODE_ENV'],
    PORT: port,
    DATABASE_URL: config.DATABASE_URL as string,
    JWT_SECRET: config.JWT_SECRET as string,
    MOCKPAY_BASE_URL: config.MOCKPAY_BASE_URL as string,
    MOCKPAY_SECRET_KEY: config.MOCKPAY_SECRET_KEY as string,
    MOCKPAY_CURRENCY: currency as string,
    CORS_ORIGIN:
      typeof config.CORS_ORIGIN === 'string'
        ? config.CORS_ORIGIN
        : undefined,
  };
}

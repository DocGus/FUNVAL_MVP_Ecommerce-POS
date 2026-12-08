import { validateEnvironment } from './env.validation';

const validConfig = {
  NODE_ENV: 'test',
  PORT: '3000',
  DATABASE_URL: 'postgresql://user:password@localhost:5432/mvp_ecommerce',
  JWT_SECRET: 'test-secret-with-at-least-32-characters-long',
  MOCKPAY_BASE_URL: 'https://api-mock-payment.funvaltech.cloud',
  MOCKPAY_SECRET_KEY: 'sk_sandbox_test_key',
  MOCKPAY_CURRENCY: 'USD',
  CORS_ORIGIN: 'http://localhost:3000',
};

describe('validateEnvironment', () => {
  it('returns parsed configuration when all required variables are valid', () => {
    const environment = validateEnvironment(validConfig);

    expect(environment.NODE_ENV).toBe('test');
    expect(environment.PORT).toBe(3000);
    expect(environment.CORS_ORIGIN).toBe('http://localhost:3000');
  });

  it('rejects configuration when a required variable is missing', () => {
    const { DATABASE_URL: _databaseUrl, ...missingDatabaseUrl } = validConfig;

    expect(() => validateEnvironment(missingDatabaseUrl)).toThrow(
      'DATABASE_URL es obligatoria.',
    );
  });
});

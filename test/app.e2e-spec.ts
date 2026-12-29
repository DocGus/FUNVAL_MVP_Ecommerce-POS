import { Test, TestingModule } from '@nestjs/testing';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/bootstrap';

process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '3000';
process.env.DATABASE_URL ??= 'postgresql://user:password@localhost:5432/mvp_ecommerce';
process.env.JWT_SECRET ??= 'test-secret-with-at-least-32-characters-long';
process.env.MOCKPAY_BASE_URL ??= 'https://api-mock-payment.funvaltech.cloud';
process.env.MOCKPAY_SECRET_KEY ??= 'sk_sandbox_test_key';
process.env.MOCKPAY_CURRENCY ??= 'USD';
process.env.CORS_ORIGIN ??= 'http://localhost:3000';

describe('AppController (e2e)', () => {
  let app: NestExpressApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app, moduleFixture.get(ConfigService));
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/docs (GET)', () => {
    return request(app.getHttpServer()).get('/docs').expect(200);
  });

  it('exposes the OpenAPI document without an /api prefix', () => {
    return request(app.getHttpServer())
      .get('/docs-json')
      .expect(200)
      .expect(({ body }) => {
        expect(body.paths['/']).toBeDefined();
        expect(body.paths['/api']).toBeUndefined();
      });
  });

  it('applies the configured CORS origin', () => {
    return request(app.getHttpServer())
      .get('/')
      .set('Origin', 'http://localhost:3000')
      .expect(200)
      .expect('access-control-allow-origin', 'http://localhost:3000');
  });

  afterEach(async () => {
    await app.close();
  });
});

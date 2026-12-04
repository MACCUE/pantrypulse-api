import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('PantryPulse API is running');
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', service: 'pantrypulse-api' });
  });

  it('rejects a reservation with a non-positive quantity', () => {
    return request(app.getHttpServer())
      .post('/reservations')
      .send({ listingId: 'listing-1', recipientId: 'recipient-1', quantity: 0 })
      .expect(400);
  });

  it('rejects malformed pickup codes before reaching the service', () => {
    return request(app.getHttpServer())
      .patch('/reservations/reservation-1/complete')
      .send({ pickupCode: 'bad' })
      .expect(400);
  });

  afterEach(async () => {
    await app.close();
  });
});

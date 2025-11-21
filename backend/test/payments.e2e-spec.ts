import * as pactum from 'pactum';
import setup from './setup.e2e';
import { INestApplication } from '@nestjs/common';
import { PrismaService } from 'src/database/prisma.service';
import { createUser } from './test-auth-helpers';

describe('Payments', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userAccessToken: string;

  beforeAll(async () => {
    const { app: nestApp, prisma: prismaService } = await setup();
    app = nestApp;
    prisma = prismaService;

    // Create user
    await createUser(prisma);

    // Login
    userAccessToken = await pactum
      .spec()
      .post('/auth/login')
      .withBody({ email: 'user@gmail.com', password: 'password' })
      .returns('tokens.accessToken');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Create Payment Intent', () => {
    it('should fail without token', () => {
      return pactum
        .spec()
        .post('/payments/intent')
        .withBody({ amount: 100, paymentMethod: 'card' })
        .expectStatus(401);
    });

    it('should fail with missing payment method', () => {
      return pactum
        .spec()
        .post('/payments/intent')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ amount: 100 })
        .expectStatus(400);
    });

    it('should create payment intent with valid method', () => {
      return pactum
        .spec()
        .post('/payments/intent')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ amount: 100, paymentMethod: 'card' })
        .expectStatus(201)
        .expectJsonLike({ amount: 10000, currency: 'usd' });
    });
  });
});

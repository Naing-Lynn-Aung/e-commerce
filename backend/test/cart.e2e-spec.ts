import * as pactum from 'pactum';
import setup from './setup.e2e';
import { PrismaService } from 'src/database/prisma.service';
import { INestApplication } from '@nestjs/common';
import { createUser } from './test-auth-helpers';

describe('Cart', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userAccessToken: string;
  let productId: number;
  beforeAll(async () => {
    const { app: nestApp, prisma: prismaService } = await setup();
    app = nestApp;
    prisma = prismaService;

    await createUser(prisma);

    userAccessToken = await pactum
      .spec()
      .post('/auth/login')
      .withBody({ email: 'user@gmail.com', password: 'password' })
      .returns('tokens.accessToken');

    const product = await prisma.product.create({
      data: {
        title: 'Mouse',
        price: 25,
        stock: 10,
      },
    });
    productId = product.id;
  });

  afterAll(async () => {
    await app.close();
  });
  describe('Get Cart', () => {
    it('should return empty cart initially', () => {
      return pactum
        .spec()
        .get('/cart')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(200)
        .expectJsonLike({ items: [] });
    });
  });
  describe('Add Item', () => {
    it('should fail with invalid product', () => {
      return pactum
        .spec()
        .post('/cart/add')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ productId: 9999, quantity: 1 })
        .expectStatus(404);
    });

    it('should fail with excessive quantity', () => {
      return pactum
        .spec()
        .post('/cart/add')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ productId, quantity: 999 })
        .expectStatus(400);
    });

    it('should add item successfully', () => {
      return pactum
        .spec()
        .post('/cart/add')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ productId, quantity: 2 })
        .expectStatus(201);
    });
  });
  describe('Update Item', () => {
    it('should fail with excessive quantity', () => {
      return pactum
        .spec()
        .patch('/cart/update')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ productId, quantity: 999 })
        .expectStatus(400);
    });

    it('should update item quantity', () => {
      return pactum
        .spec()
        .patch('/cart/update')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ productId, quantity: 1 })
        .expectStatus(200)
        .expectJsonLike({ quantity: 1 });
    });
  });
  describe('Remove Item', () => {
    it('should fail with invalid product', () => {
      return pactum
        .spec()
        .delete('/cart/remove/9999')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(404);
    });

    it('should remove item successfully', () => {
      return pactum
        .spec()
        .delete(`/cart/remove/${productId}`)
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(200)
        .expectJsonLike({ success: true });
    });
  });
  describe('Clear Cart', () => {
    it('should add item again', () => {
      return pactum
        .spec()
        .post('/cart/add')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ productId, quantity: 1 })
        .expectStatus(201);
    });

    it('should clear cart successfully', () => {
      return pactum
        .spec()
        .delete('/cart/clear')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(200)
        .expectJsonLike({ success: true });
    });

    it('should return empty cart after clearing', () => {
      return pactum
        .spec()
        .get('/cart')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(200)
        .expectJsonLike({ items: [] });
    });
  });
});

import * as pactum from 'pactum';
import setup from './setup.e2e';
import { PrismaService } from 'src/database/prisma.service';
import { INestApplication } from '@nestjs/common';
import { createTestUsers, loginTestUsers } from './test-auth-helpers';

describe('Product', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAccessToken: string;
  let userAccessToken: string;
  let productId: number;
  let categoryId: number;

  beforeAll(async () => {
    const { app: nestApp, prisma: prismaService } = await setup();
    app = nestApp;
    prisma = prismaService;

    const category = await prisma.category.create({ data: { name: 'Tech' } });
    categoryId = category.id;
    await createTestUsers(prisma);
    const tokens = await loginTestUsers();
    adminAccessToken = tokens.adminAccessToken;
    userAccessToken = tokens.userAccessToken;
  });
  afterAll(async () => {
    await app.close();
  });

  describe('Create Product', () => {
    it('should fail without token', () => {
      return pactum
        .spec()
        .post('/products')
        .withBody({ title: 'Laptop', price: 1000, stock: 10 })
        .expectStatus(401);
    });
    it('should fail with non-admin token', () => {
      return pactum
        .spec()
        .post('/products')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ title: 'Laptop', price: 1000, stock: 10 })
        .expectStatus(403);
    });
    it('should fail with invalid category', () => {
      return pactum
        .spec()
        .post('/products')
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .withBody({
          title: 'Laptop',
          price: 1000,
          stock: 10,
          categoryId: 9999,
        })
        .expectStatus(400);
    });
    it('should create product with admin token', async () => {
      const res: number = await pactum
        .spec()
        .post('/products')
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .withBody({
          title: 'Laptop',
          price: 1000,
          stock: 10,
          categoryId,
        })
        .expectStatus(201)
        .returns('id');
      productId = res;
    });
  });
  describe('Get Product', () => {
    it('should return all products', () => {
      return pactum
        .spec()
        .get('/products')
        .expectStatus(200)
        .expectJsonLike([{ title: 'Laptop' }]);
    });
    it('should return product by ID', () => {
      return pactum
        .spec()
        .get(`/products/${productId}`)
        .expectStatus(200)
        .expectJsonLike({ title: 'Laptop' });
    });
    it('should return 404 for invalid ID', () => {
      return pactum.spec().get('/products/9999').expectStatus(404);
    });
  });
  describe('Update Product', () => {
    it('should fail without token', () => {
      return pactum
        .spec()
        .patch(`/products/${productId}`)
        .withBody({ title: 'Updated Laptop' })
        .expectStatus(401);
    });
    it('should fail with non-admin token', () => {
      return pactum
        .spec()
        .patch(`/products/${productId}`)
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ title: 'Updated Laptop' })
        .expectStatus(403);
    });
    it('should update product with admin token', () => {
      return pactum
        .spec()
        .patch(`/products/${productId}`)
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .withBody({ title: 'Updated Laptop' })
        .expectStatus(200)
        .expectJsonLike({ title: 'Updated Laptop' });
    });
  });
  describe('Delete Product', () => {
    it('should fail without token', () => {
      return pactum.spec().delete(`/products/${productId}`).expectStatus(401);
    });
    it('should fail with non-admin token', () => {
      return pactum
        .spec()
        .delete(`/products/${productId}`)
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(403);
    });
    it('should delete product with admin token', () => {
      return pactum
        .spec()
        .delete(`/products/${productId}`)
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .expectStatus(200);
    });
    it('should return 404 after deletion', () => {
      return pactum.spec().get(`/products/${productId}`).expectStatus(404);
    });
  });
});

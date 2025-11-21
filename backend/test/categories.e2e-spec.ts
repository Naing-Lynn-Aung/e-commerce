import * as pactum from 'pactum';
import setup from './setup.e2e';
import { PrismaService } from 'src/database/prisma.service';
import { INestApplication } from '@nestjs/common';
import { createTestUsers, loginTestUsers } from './test-auth-helpers';

describe('Category', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAccessToken: string;
  let userAccessToken: string;
  let categoryId: number;

  beforeAll(async () => {
    const { app: nestApp, prisma: prismaService } = await setup();
    app = nestApp;
    prisma = prismaService;
    await createTestUsers(prisma);
    const tokens = await loginTestUsers();
    adminAccessToken = tokens.adminAccessToken;
    userAccessToken = tokens.userAccessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('create category', () => {
    it('should fail without token', () => {
      return pactum
        .spec()
        .post('/categories')
        .withBody({ name: 'Electronics' })
        .expectStatus(401);
    });
    it('should fail if not admin', () => {
      return pactum
        .spec()
        .post('/categories')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ name: 'Electronics' })
        .expectStatus(403);
    });
    it('should create category with admin token', async () => {
      const res: number = await pactum
        .spec()
        .post('/categories')
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .withBody({ name: 'Electronics' })
        .expectStatus(201)
        .returns('id');
      categoryId = res;
    });
  });
  describe('Find Category', () => {
    it('should return single category by id', () => {
      return pactum
        .spec()
        .get(`/categories/${categoryId}`)
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(200)
        .expectJsonLike({ name: 'Electronics' });
    });
    it('should fail for invalid ID', () => {
      return pactum
        .spec()
        .get('/categories/9999')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(404);
    });
  });
  describe('Update Category', () => {
    it('should fail without token', () => {
      return pactum
        .spec()
        .patch(`/categories/${categoryId}`)
        .withBody({ name: 'Updated Electronics' })
        .expectStatus(401);
    });
    it('should fail with user token', () => {
      return pactum
        .spec()
        .patch(`/categories/${categoryId}`)
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ name: 'Updated Electronics' })
        .expectStatus(403);
    });
    it('should update category with admin token', () => {
      return pactum
        .spec()
        .patch(`/categories/${categoryId}`)
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .withBody({ name: 'Updated Electronics' })
        .expectStatus(200)
        .expectJsonLike({ name: 'Updated Electronics' });
    });
  });
  describe('Delete Category', () => {
    it('should fail without token', () => {
      return pactum
        .spec()
        .delete(`/categories/${categoryId}`)
        .expectStatus(401);
    });
    it('should fail with user token', () => {
      return pactum
        .spec()
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .delete(`/categories/${categoryId}`)
        .expectStatus(403);
    });
    it('should delete category with admin token', () => {
      return pactum
        .spec()
        .delete(`/categories/${categoryId}`)
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .expectStatus(200);
    });
  });
});

import * as pactum from 'pactum';
import setup from './setup.e2e';
import { PrismaService } from 'src/database/prisma.service';
import { INestApplication } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { createTestUsers, loginTestUsers } from './test-auth-helpers';

describe('Order', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userAccessToken: string;
  let adminAccessToken: string;
  let orderId: number;

  beforeAll(async () => {
    const { app: nestApp, prisma: prismaService } = await setup();
    app = nestApp;
    prisma = prismaService;
    await createTestUsers(prisma);
    const tokens = await loginTestUsers();
    adminAccessToken = tokens.adminAccessToken;
    userAccessToken = tokens.userAccessToken;

    const product = await prisma.product.create({
      data: {
        title: 'Keyboard',
        price: 50,
        stock: 10,
      },
    });
    const user = await prisma.user.findUnique({
      where: { email: 'user@gmail.com' },
    });
    const cart = await prisma.cart.upsert({
      where: { userId: user!.id },
      update: {},
      create: { userId: user!.id },
    });
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: product.id,
        quantity: 2,
      },
    });
  });
  afterAll(async () => {
    await app.close();
  });
  describe('Create Order', () => {
    it('should fail with empty cart', async () => {
      await prisma.user.create({
        data: {
          name: 'Empty',
          email: 'empty@gmail.com',
          password: await bcrypt.hash('password', 10),
          role: 'USER',
        },
      });

      const token: string = await pactum
        .spec()
        .post('/auth/login')
        .withBody({ email: 'empty@gmail.com', password: 'password' })
        .returns('tokens.accessToken');

      return pactum
        .spec()
        .post('/orders')
        .withHeaders({ Authorization: `Bearer ${token}` })
        .withBody({ paymentMethod: 'card' })
        .expectStatus(400);
    });

    it('should create order from cart', async () => {
      const res: number = await pactum
        .spec()
        .post('/orders')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .withBody({ paymentMethod: 'card', shippingAddress: '123 Street' })
        .expectStatus(201)
        .returns('order.id');

      orderId = res;
    });
  });

  describe('List Orders', () => {
    it('should list user orders', () => {
      return pactum
        .spec()
        .get('/orders')
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(200)
        .expectJsonLike([{ id: orderId }]);
    });

    it('should list all orders for admin', () => {
      return pactum
        .spec()
        .get('/orders')
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .expectStatus(200)
        .expectJsonLike([{ id: orderId }]);
    });
  });

  describe('Get Order By ID', () => {
    it('should get own order', () => {
      return pactum
        .spec()
        .get(`/orders/${orderId}`)
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(200)
        .expectJsonLike({ id: orderId });
    });

    it('should fail for unauthorized user', async () => {
      await prisma.user.create({
        data: {
          name: 'Other',
          email: 'other@gmail.com',
          password: await bcrypt.hash('other123', 10),
          role: 'USER',
        },
      });

      const token: string = await pactum
        .spec()
        .post('/auth/login')
        .withBody({ email: 'other@gmail.com', password: 'other123' })
        .returns('tokens.accessToken');

      return pactum
        .spec()
        .get(`/orders/${orderId}`)
        .withHeaders({ Authorization: `Bearer ${token}` })
        .expectStatus(403);
    });
  });

  describe('Confirm Order', () => {
    it('should fail without admin token', () => {
      return pactum
        .spec()
        .patch(`/orders/${orderId}/confirm`)
        .withHeaders({ Authorization: `Bearer ${userAccessToken}` })
        .expectStatus(403);
    });

    it('should confirm order with admin token', () => {
      return pactum
        .spec()
        .patch(`/orders/${orderId}/confirm`)
        .withHeaders({ Authorization: `Bearer ${adminAccessToken}` })
        .expectStatus(200)
        .expectJsonLike({ success: true });
    });
  });
});

import * as pactum from 'pactum';
import setup from './setup.e2e';
import { INestApplication } from '@nestjs/common';
import { PrismaService } from 'src/database/prisma.service';
import { PaymentsService } from 'src/modules/payments/payments.service';
import Stripe from 'stripe';
import { createUser } from './test-auth-helpers';

describe('Stripe Webhook', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let paymentsService: PaymentsService;

  beforeAll(async () => {
    const { app: nestApp, prisma: prismaService, payments } = await setup();
    app = nestApp;
    prisma = prismaService;
    paymentsService = payments;

    await createUser(prisma);

    const user = await prisma.user.findUnique({
      where: { email: 'user@gmail.com' },
    });
    await prisma.order.create({
      data: {
        userId: user!.id,
        total: 100,
        status: 'PENDING',
        stripePaymentId: 'pi_test_123', // 👈 must match the test event
        paymentMethod: 'card',
        shippingAddress: '123 Test St',
        items: {
          create: [
            {
              product: {
                create: {
                  title: 'Test Product',
                  price: 100,
                  stock: 10,
                },
              },
              quantity: 1,
              price: 100,
            },
          ],
        },
      },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('should fail without signature', () => {
    return pactum
      .spec()
      .post('/webhooks/stripe')
      .withBody({ dummy: true })
      .expectStatus(400)
      .expectBody({ error: 'Missing signature' });
  });

  it('should fail with invalid signature', () => {
    return pactum
      .spec()
      .post('/webhooks/stripe')
      .withHeaders({ 'stripe-signature': 'invalid' })
      .withBody({ dummy: true })
      .expectStatus(400)
      .expectBody({ error: 'Invalid Stripe webhook signature' });
  });

  it('should succeed with valid event', async () => {
    const event = {
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_test_123' } },
    } as Partial<Stripe.Event> as Stripe.Event;
    jest.spyOn(paymentsService, 'constructEvent').mockReturnValueOnce(event);

    return pactum
      .spec()
      .post('/webhooks/stripe')
      .withHeaders({ 'stripe-signature': 'valid' })
      .withBody(event)
      .expectStatus(200)
      .expectJsonLike({ received: true });
  });
});

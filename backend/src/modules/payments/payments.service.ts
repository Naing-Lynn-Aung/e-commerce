import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  stripe: Stripe;
  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET || '', {
      apiVersion: '2025-10-29.clover',
    });
  }

  async createPayment(amount: number, paymentMethod: string) {
    try {
      const amountInCents = Math.round(amount * 100);
      const payload: Stripe.PaymentIntentCreateParams = {
        amount: amountInCents,
        currency: 'usd',
        payment_method_types: [paymentMethod],
      };
      const pi = await this.stripe.paymentIntents.create(payload);
      return pi;
    } catch {
      throw new HttpException(
        'Failed to create payment intent',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
  constructEvent(rawBody: Buffer, signature: string) {
    try {
      return this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET || '',
      );
    } catch {
      throw new HttpException(
        'Invalid Stripe webhook signature',
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}

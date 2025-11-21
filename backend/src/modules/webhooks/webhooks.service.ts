import { Injectable } from '@nestjs/common';
import { PaymentsService } from '../payments/payments.service';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class WebhooksService {
  constructor(
    private paymentsService: PaymentsService,
    private ordersService: OrdersService,
  ) {}

  async handleStripeWebhook(rawBody: Buffer, sig: string) {
    const event = this.paymentsService.constructEvent(rawBody, sig);

    if (event.type === 'payment_intent.succeeded') {
      const pi = event.data.object;
      await this.ordersService.confirmOrderByPaymentIntent(pi.id);
    }

    return { received: true };
  }
}

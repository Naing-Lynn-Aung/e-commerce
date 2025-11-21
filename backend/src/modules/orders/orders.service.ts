import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/database/prisma.service';
import { PaymentsService } from '../payments/payments.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private paymentsService: PaymentsService,
  ) {}

  async createOrderFromCart(
    userId: number,
    paymentMethod: string,
    shippingAddress: string,
  ) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });
    if (!cart || cart.items.length === 0)
      throw new HttpException('Empty cart', HttpStatus.BAD_REQUEST);

    let total = 0;
    const orderItemsData: Prisma.OrderItemCreateWithoutOrderInput[] = [];
    for (const item of cart.items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
      });
      if (!product)
        throw new HttpException(
          'Product not found during order',
          HttpStatus.BAD_REQUEST,
        );

      total += product.price * item.quantity;
      orderItemsData.push({
        product: { connect: { id: product.id } },
        quantity: item.quantity,
        price: product.price,
      });
    }
    const payment = await this.paymentsService.createPayment(
      total,
      paymentMethod,
    );
    const order = await this.prisma.order.create({
      data: {
        userId,
        total,
        status: 'PENDING',
        stripePaymentId: payment.id,
        paymentMethod,
        shippingAddress,
        items: { create: orderItemsData },
      },
      include: {
        items: true,
      },
    });
    return { order, clientSecret: payment.client_secret };
  }

  async listOrdersForUser(userId: number, role: string) {
    if (role === 'ADMIN') {
      return this.prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
    }
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOrder(userId: number, role: string, orderId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order)
      throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
    if (order.userId !== userId && role !== 'ADMIN')
      throw new HttpException('Forbidden', HttpStatus.FORBIDDEN);
    return order;
  }

  async confirmOrderById(orderId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order)
      throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
    return this.finalizeOrder(order);
  }

  async confirmOrderByPaymentIntent(paymentIntentId: string) {
    const order = await this.prisma.order.findFirst({
      where: { stripePaymentId: paymentIntentId },
    });
    if (!order)
      throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
    return this.finalizeOrder(order);
  }

  private async finalizeOrder(order: { id: number; userId: number }) {
    await this.prisma.order.update({
      where: { id: order.id },
      data: { status: 'PAID' },
    });
    const cart = await this.prisma.cart.findUnique({
      where: { userId: order.userId },
    });
    if (cart) {
      await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    }
    return { success: true };
  }
}

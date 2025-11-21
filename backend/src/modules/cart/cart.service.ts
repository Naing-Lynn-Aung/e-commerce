import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/database/prisma.service';

@Injectable()
export class CartService {
  constructor(private prisma: PrismaService) {}

  async getCartByUser(userId: number) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });
    if (!cart) return { items: [] };
    return cart;
  }

  async addItem(userId: number, productId: number, quantity = 1) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product)
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
    if (quantity > product.stock)
      throw new HttpException('Not enough stock', HttpStatus.BAD_REQUEST);

    let cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) cart = await this.prisma.cart.create({ data: { userId } });
    const existing = await this.prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId },
    });
    if (existing) {
      return this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + quantity },
      });
    }
    return this.prisma.cartItem.create({
      data: {
        cart: { connect: { id: cart.id } },
        product: { connect: { id: productId } },
        quantity,
      },
    });
  }

  async updateItem(userId: number, productId: number, quantity: number) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) throw new HttpException('Cart not found', HttpStatus.NOT_FOUND);

    const existing = await this.prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId },
    });
    if (!existing)
      throw new HttpException('Cart item not found', HttpStatus.NOT_FOUND);

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product)
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
    if (quantity > product.stock)
      throw new HttpException('Not enough stock', HttpStatus.BAD_REQUEST);

    return this.prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity },
      include: { product: true },
    });
  }

  removeItem(cartItemId: number) {
    return this.prisma.cartItem.delete({ where: { id: cartItemId } });
  }

  async removeItemByProduct(userId: number, productId: number) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) throw new HttpException('Cart not found', HttpStatus.NOT_FOUND);
    const existing = await this.prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId },
    });
    if (!existing)
      throw new HttpException('Cart item not found', HttpStatus.NOT_FOUND);
    await this.prisma.cartItem.delete({ where: { id: existing.id } });
    return { success: true };
  }

  async clearCart(userId: number) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) return { success: false };
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return { success: true };
  }
}

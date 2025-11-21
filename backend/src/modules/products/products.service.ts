import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/database/prisma.service';
import { CreateProductDto, UpdateProductDto } from './dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  getAll() {
    return this.prisma.product.findMany({
      include: {
        category: true,
        cartItems: true,
        orderItems: true,
      },
    });
  }

  async getById(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true, cartItems: true, orderItems: true },
    });
    if (!product)
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
    return product;
  }

  async create(data: CreateProductDto) {
    if (data.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: data.categoryId },
      });
      if (!category)
        throw new HttpException('Invalid category', HttpStatus.BAD_REQUEST);
    }
    return this.prisma.product.create({ data });
  }

  update(id: number, data: UpdateProductDto) {
    return this.prisma.product.update({ where: { id }, data });
  }

  async delete(id: number) {
    const usedInOrder = await this.prisma.orderItem.findFirst({
      where: { productId: id },
    });
    if (usedInOrder) {
      throw new HttpException(
        'Cannot delete product used in orders',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.prisma.product.delete({ where: { id } });
    return true;
  }
}

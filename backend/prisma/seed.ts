import { PrismaClient, Product } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma: PrismaClient = new PrismaClient();

async function main(): Promise<void> {
  try {
    // Create Admin User
    const hashedAdminPassword = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {},
      create: {
        name: 'Admin',
        email: 'admin@example.com',
        password: hashedAdminPassword,
        role: 'ADMIN',
      },
    });

    // Create Sample Users
    const hashedUserPassword = await bcrypt.hash('user123', 10);
    const user1 = await prisma.user.upsert({
      where: { email: 'user1@example.com' },
      update: {},
      create: {
        name: 'John Doe',
        email: 'user1@example.com',
        password: hashedUserPassword,
        role: 'USER',
      },
    });

    const user2 = await prisma.user.upsert({
      where: { email: 'user2@example.com' },
      update: {},
      create: {
        name: 'Jane Smith',
        email: 'user2@example.com',
        password: hashedUserPassword,
        role: 'USER',
      },
    });

    // Create Categories
    await prisma.category.createMany({
      data: [
        { name: 'Apparel' },
        { name: 'Accessories' },
        { name: 'Electronics' },
      ],
      skipDuplicates: true,
    });

    const categoryMap = await prisma.category.findMany();

    // Create Sample Products
    const sampleProducts = [
      {
        id: 1,
        title: 'T-Shirt',
        description: 'Comfortable cotton t-shirt',
        price: 19.99,
        stock: 100,
        categoryId: categoryMap.find((cat) => cat.name === 'Apparel')?.id,
      },
      {
        id: 2,
        title: 'Mug',
        description: 'Ceramic coffee mug',
        price: 9.99,
        stock: 50,
        categoryId: categoryMap.find((cat) => cat.name === 'Accessories')?.id,
      },
      {
        id: 3,
        title: 'Laptop',
        description: 'High-performance laptop',
        price: 999.99,
        stock: 10,
        categoryId: categoryMap.find((cat) => cat.name === 'Electronics')?.id,
      },
      {
        id: 4,
        title: 'Headphones',
        description: 'Wireless noise-cancelling headphones',
        price: 199.99,
        stock: 25,
        categoryId: categoryMap.find((cat) => cat.name === 'Electronics')?.id,
      },
    ];

    const products: Product[] = [];
    for (const p of sampleProducts) {
      const product = await prisma.product.create({ data: p });
      products.push(product);
    }

    // Create Sample Cart with Items
    const cart = await prisma.cart.upsert({
      where: { userId: user1.id },
      update: {},
      create: { userId: user1.id },
    });

    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    await prisma.cartItem.createMany({
      data: [
        {
          cartId: cart.id,
          productId: products[0].id,
          quantity: 2,
        },
        {
          cartId: cart.id,
          productId: products[1].id,
          quantity: 1,
        },
      ],
    });

    // Create Sample Orders
    const order = await prisma.order.create({
      data: {
        userId: user1.id,
        total: 49.97,
        status: 'PAID',
        paymentMethod: 'card',
        shippingAddress: 'something',
        items: {
          create: [
            {
              product: { connect: { id: products[0].id } },
              quantity: 2,
              price: products[0].price,
            },
            {
              product: { connect: { id: products[1].id } },
              quantity: 1,
              price: products[1].price,
            },
          ],
        },
      },
    });

    console.log('✅ Seed finished successfully');
    console.log({ admin, user1, user2, products, cart, order });
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('❌ Seed error:', error.message);
    } else {
      console.error('❌ Seed error:', error);
    }
    throw error;
  }
}

main()
  .catch((error: unknown) => {
    if (error instanceof Error) {
      console.error('Fatal error:', error.message);
    }
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

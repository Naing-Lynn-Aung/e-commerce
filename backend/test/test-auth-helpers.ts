import * as pactum from 'pactum';
import { PrismaService } from 'src/database/prisma.service';
import * as bcrypt from 'bcryptjs';

export async function createTestUsers(prisma: PrismaService) {
  const hashedPassword = await bcrypt.hash('password', 10);

  await prisma.user.createMany({
    data: [
      {
        name: 'Admin',
        email: 'admin@gmail.com',
        password: hashedPassword,
        role: 'ADMIN',
      },
      {
        name: 'User',
        email: 'user@gmail.com',
        password: hashedPassword,
        role: 'USER',
      },
    ],
    skipDuplicates: true,
  });
}

export async function loginTestUsers(): Promise<{
  adminAccessToken: string;
  userAccessToken: string;
}> {
  const adminAccessToken: string = await pactum
    .spec()
    .post('/auth/login')
    .withBody({ email: 'admin@gmail.com', password: 'password' })
    .expectStatus(200)
    .returns('tokens.accessToken');

  const userAccessToken: string = await pactum
    .spec()
    .post('/auth/login')
    .withBody({ email: 'user@gmail.com', password: 'password' })
    .expectStatus(200)
    .returns('tokens.accessToken');

  return { adminAccessToken, userAccessToken };
}

export async function createUser(prisma: PrismaService) {
  await prisma.user.upsert({
    where: { email: 'user@gmail.com' },
    update: {},
    create: {
      name: 'User',
      email: 'user@gmail.com',
      password: await bcrypt.hash('password', 10),
      role: 'USER',
    },
  });
}

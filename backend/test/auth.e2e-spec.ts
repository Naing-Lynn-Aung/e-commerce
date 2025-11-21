import * as pactum from 'pactum';
import setup from './setup.e2e';
import { LoginDto, RegisterDto } from 'src/modules/auth/dto';
import { PrismaService } from 'src/database/prisma.service';
import { INestApplication } from '@nestjs/common';

describe('Auth E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    const { app: nestApp, prisma: prismaService } = await setup();
    app = nestApp;
    prisma = prismaService;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Signup', () => {
    const dto: RegisterDto = {
      name: 'test',
      email: 'test@gmail.com',
      password: 'password',
    };

    it('signup should fail if name missing', () => {
      return pactum
        .spec()
        .post('/auth/register')
        .withBody({ email: dto.email, password: dto.password })
        .expectStatus(400);
    });

    it('signup should fail if email missing', () => {
      return pactum
        .spec()
        .post('/auth/register')
        .withBody({ name: dto.name, password: dto.password })
        .expectStatus(400);
    });
    it('signup should fail if password missing', () => {
      return pactum
        .spec()
        .post('/auth/register')
        .withBody({ name: dto.name, email: dto.email })
        .expectStatus(400);
    });
    it('signup should success ', () => {
      return pactum
        .spec()
        .post('/auth/register')
        .withBody({ name: dto.name, email: dto.email, password: dto.password })
        .expectStatus(201);
    });
  });

  describe('Signin', () => {
    const dto: LoginDto = {
      email: 'test@gmail.com',
      password: 'password',
    };
    it('signin should fail if email incorrect', () => {
      return pactum
        .spec()
        .post('/auth/login')
        .withBody({ email: 'ad@gmail.com', password: dto.password })
        .expectStatus(401);
    });
    it('signin should fail if password incorrect', () => {
      return pactum
        .spec()
        .post('/auth/login')
        .withBody({ email: dto.email, password: 'pass' })
        .expectStatus(401);
    });
    it('should throw if no body provided', () => {
      return pactum.spec().post('/auth/login').expectStatus(400);
    });

    it('signin should success', () => {
      return pactum
        .spec()
        .post('/auth/login')
        .withBody({ email: dto.email, password: dto.password })
        .expectStatus(200)
        .stores('userAccessToken', 'tokens.accessToken');
    });
  });

  describe('Logout', () => {
    let userId: number | undefined;
    beforeAll(async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'test@gmail.com' },
      });
      userId = user?.id;
    });

    it('should logout successfully', () => {
      return pactum
        .spec()
        .post('/auth/logout')
        .withBody({ userId })
        .expectStatus(200);
    });
  });

  describe('Me', () => {
    it('should get valid with valid token', () => {
      return pactum
        .spec()
        .get('/auth/me')
        .withHeaders({ Authorization: 'Bearer $S{userAccessToken}' })
        .expectStatus(200)
        .expectJsonLike({ email: 'test@gmail.com' });
    });
    it('should fail without token', () => {
      return pactum.spec().get('/auth/me').expectStatus(401);
    });
  });

  describe('Refresh token', () => {
    let userId: number | undefined;
    let refreshToken: string;
    beforeAll(async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'test@gmail.com' },
      });
      userId = user?.id;
      const res: string = await pactum
        .spec()
        .post('/auth/login')
        .withBody({ email: 'test@gmail.com', password: 'password' })
        .expectStatus(200)
        .returns('tokens.refreshToken');

      refreshToken = res;
    });
    it('should fail with invalid refresh token', () => {
      return pactum
        .spec()
        .post('/auth/refresh')
        .withBody({ userId, refreshToken: 'invalid-token' })
        .expectStatus(401);
    });
    it('should refresh tokens successfully', () => {
      return pactum
        .spec()
        .post('/auth/refresh')
        .withBody({ userId, refreshToken })
        .expectStatus(200)
        .stores('userAccessToken', 'accessToken');
    });
  });
});

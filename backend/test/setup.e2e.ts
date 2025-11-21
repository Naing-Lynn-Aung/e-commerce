import { Test } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import { PrismaService } from '../src/database/prisma.service';
import { AppModule } from '../src/app.module';
import { PaymentsService } from '../src/modules/payments/payments.service';

import * as pactum from 'pactum';
import { cleanDatabase } from './prisma-test-utils';

export default async function setup() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
    }),
  );
  await app.init();
  await app.listen(0);
  const prisma = moduleRef.get(PrismaService);
  const payments = app.get(PaymentsService);
  const url = await app.getUrl();

  await cleanDatabase();
  pactum.request.setBaseUrl(url);

  return { app, prisma, payments, url };
}

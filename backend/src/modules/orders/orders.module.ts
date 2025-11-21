import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/database/prisma.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PaymentsModule } from '../payments/payments.module';
import { JwtGuard } from 'src/common/guards/jwt.guard';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Module({
  imports: [PrismaModule, PaymentsModule, AuthModule],
  controllers: [OrdersController],
  providers: [OrdersService, JwtGuard, RolesGuard],
  exports: [OrdersService],
})
export class OrdersModule {}

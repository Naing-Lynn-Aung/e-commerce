import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtGuard } from 'src/common/guards/jwt.guard';
import { AuthModule } from '../auth/auth.module';
import { PaymentsController } from './payments.controller';

@Module({
  imports: [AuthModule],
  providers: [PaymentsService, JwtGuard],
  controllers: [PaymentsController],
  exports: [PaymentsService],
})
export class PaymentsModule {}

import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/database/prisma.module';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtGuard } from 'src/common/guards/jwt.guard';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [ProductsController],
  providers: [ProductsService, RolesGuard, JwtGuard],
})
export class ProductsModule {}

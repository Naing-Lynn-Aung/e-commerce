import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtGuard } from 'src/common/guards/jwt.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';

interface RequestWithUser extends Request {
  user: {
    sub: number;
    email: string;
    role: string;
  };
}

@Controller('orders')
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @UseGuards(JwtGuard)
  @Post()
  create(@Req() req: RequestWithUser, @Body() body: CreateOrderDto) {
    return this.ordersService.createOrderFromCart(
      req.user.sub,
      body.paymentMethod || 'card',
      body.shippingAddress,
    );
  }

  @UseGuards(JwtGuard)
  @Get()
  list(@Req() req: RequestWithUser) {
    return this.ordersService.listOrdersForUser(req.user.sub, req.user.role);
  }

  @UseGuards(JwtGuard)
  @Get(':id')
  getOne(@Req() req: RequestWithUser, @Param('id') id: string) {
    return this.ordersService.getOrder(req.user.sub, req.user.role, Number(id));
  }

  // Admin can confirm order
  @UseGuards(JwtGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch(':id/confirm')
  confirm(@Param('id') id: string) {
    return this.ordersService.confirmOrderById(Number(id));
  }
}

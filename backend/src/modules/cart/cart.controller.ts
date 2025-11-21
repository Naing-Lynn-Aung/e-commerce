import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtGuard } from 'src/common/guards/jwt.guard';
import { AddCartItemDto, UpdateCartItemDto } from './dto';

interface RequestWithUser extends Request {
  user: {
    sub: number;
    email: string;
    role: string;
  };
}

@Controller('cart')
export class CartController {
  constructor(private cartService: CartService) {}

  @UseGuards(JwtGuard)
  @Get()
  getCart(@Req() req: RequestWithUser) {
    return this.cartService.getCartByUser(req.user.sub);
  }

  @UseGuards(JwtGuard)
  @Post('add')
  add(@Req() req: RequestWithUser, @Body() body: AddCartItemDto) {
    return this.cartService.addItem(
      req.user.sub,
      body.productId,
      body.quantity,
    );
  }

  @UseGuards(JwtGuard)
  @Patch('update')
  update(@Req() req: RequestWithUser, @Body() body: UpdateCartItemDto) {
    return this.cartService.updateItem(
      req.user.sub,
      body.productId,
      body.quantity,
    );
  }

  // NEW: DELETE /cart/remove/:productId
  @UseGuards(JwtGuard)
  @Delete('remove/:productId')
  remove(@Req() req: RequestWithUser, @Param('productId') productId: string) {
    return this.cartService.removeItemByProduct(
      req.user.sub,
      Number(productId),
    );
  }

  @UseGuards(JwtGuard)
  @Delete('clear')
  clear(@Req() req: RequestWithUser) {
    return this.cartService.clearCart(req.user.sub);
  }
}

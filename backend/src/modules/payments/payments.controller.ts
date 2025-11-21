import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtGuard } from 'src/common/guards/jwt.guard';
import { CreatePaymentIntentDto } from './dto/create-payment.dto';

@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @UseGuards(JwtGuard)
  @Post('intent')
  createIntent(@Req() req: any, @Body() body: CreatePaymentIntentDto) {
    return this.paymentsService.createPayment(
      body.amount || 0,
      body.paymentMethod,
    );
  }
}

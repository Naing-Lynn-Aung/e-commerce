import { Controller, HttpStatus, Post, Req, Res } from '@nestjs/common';
import type { Response } from 'express';
import { WebhooksService } from './webhooks.service';

interface RequestWithRawBody extends Request {
  rawBody: Buffer;
}

@Controller('webhooks')
export class WebhooksController {
  constructor(private webhooksService: WebhooksService) {}
  @Post('stripe')
  async stripe(@Req() req: RequestWithRawBody, @Res() res: Response) {
    const sig = req.headers['stripe-signature'] as string | undefined;
    if (!sig)
      return res
        .status(HttpStatus.BAD_REQUEST)
        .json({ error: 'Missing signature' });
    // rawBody must be available — see middleware
    const rawBody = req['rawBody'] || req.body;
    try {
      const result = await this.webhooksService.handleStripeWebhook(
        rawBody,
        sig,
      );

      return res.status(HttpStatus.OK).json(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      return res.status(HttpStatus.BAD_REQUEST).json({ error: errorMessage });
    }
  }
}

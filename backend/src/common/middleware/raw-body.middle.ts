import { RequestHandler } from 'express';
import { json, raw } from 'express';

export const stripeRawBodyMiddleware: RequestHandler = (req, res, next) => {
  // Only for stripe webhook route
  if (req.originalUrl && req.originalUrl.startsWith('/api/webhooks/stripe')) {
    // raw body as buffer for stripe verification
    raw({ type: 'application/json' })(req, res, next);
  } else {
    json()(req, res, next);
  }
};

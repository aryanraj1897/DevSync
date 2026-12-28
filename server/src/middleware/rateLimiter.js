
import { rateLimit } from 'express-rate-limit';

// LOGIN RATE LIMITER
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,

  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },

  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

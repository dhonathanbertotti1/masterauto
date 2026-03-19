import { Router } from 'express';
import { z } from 'zod';
import { login, me } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';

const router = Router();

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

router.post('/login', validate(loginSchema), login);
router.get('/me', authenticate, me);

export default router;

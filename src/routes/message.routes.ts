import { Router } from 'express';
import { z } from 'zod';
import { send } from '../controllers/message.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';

const router = Router();
router.use(authenticate);

const sendSchema = z.object({
  body: z.object({
    phone: z.string().min(8),
    message: z.string().min(1).max(4096),
    contactId: z.string().uuid().optional(),
  }),
});

router.post('/send', validate(sendSchema), send);

export default router;

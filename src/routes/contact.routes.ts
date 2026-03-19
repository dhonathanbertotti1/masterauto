import { Router } from 'express';
import { z } from 'zod';
import { create, list, getOne, update, remove, getTags } from '../controllers/contact.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';

const router = Router();
router.use(authenticate);

const createSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    phone: z.string().min(8),
    tags: z.array(z.string()).optional(),
    notes: z.string().optional(),
    active: z.boolean().optional(),
  }),
});

const updateSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    phone: z.string().min(8).optional(),
    tags: z.array(z.string()).optional(),
    notes: z.string().optional(),
    active: z.boolean().optional(),
  }),
  params: z.object({ id: z.string().uuid() }),
});

const idSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

router.get('/tags', getTags);
router.get('/', list);
router.post('/', validate(createSchema), create);
router.get('/:id', validate(idSchema), getOne);
router.put('/:id', validate(updateSchema), update);
router.delete('/:id', validate(idSchema), remove);

export default router;

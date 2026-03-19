import { Router } from 'express';
import { z } from 'zod';
import {
  create,
  list,
  getOne,
  update,
  remove,
  addContacts,
  removeContact,
  start,
  pause,
  cancel,
} from '../controllers/campaign.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';

const router = Router();
router.use(authenticate);

const createSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    message: z.string().min(1).max(4096),
    intervalSeconds: z.number().int().min(5).max(3600).optional(),
    scheduledAt: z.string().datetime().optional(),
  }),
});

const updateSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    message: z.string().min(1).max(4096).optional(),
    intervalSeconds: z.number().int().min(5).max(3600).optional(),
  }),
  params: z.object({ id: z.string().uuid() }),
});

const addContactsSchema = z.object({
  body: z
    .object({
      contactIds: z.array(z.string().uuid()).optional(),
      tags: z.array(z.string()).optional(),
    })
    .refine((d: { contactIds?: string[]; tags?: string[] }) => (d.contactIds?.length ?? 0) > 0 || (d.tags?.length ?? 0) > 0, {
      message: 'Forneça ao menos um contactId ou uma tag',
    }),
  params: z.object({ id: z.string().uuid() }),
});

const idSchema = z.object({ params: z.object({ id: z.string().uuid() }) });
const contactIdSchema = z.object({
  params: z.object({ id: z.string().uuid(), contactId: z.string().uuid() }),
});

router.get('/', list);
router.post('/', validate(createSchema), create);
router.get('/:id', validate(idSchema), getOne);
router.put('/:id', validate(updateSchema), update);
router.delete('/:id', validate(idSchema), remove);

router.post('/:id/contacts', validate(addContactsSchema), addContacts);
router.delete('/:id/contacts/:contactId', validate(contactIdSchema), removeContact);

router.post('/:id/start', validate(idSchema), start);
router.post('/:id/pause', validate(idSchema), pause);
router.post('/:id/cancel', validate(idSchema), cancel);

export default router;

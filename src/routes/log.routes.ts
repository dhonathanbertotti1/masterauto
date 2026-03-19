import { Router } from 'express';
import { list, stats } from '../controllers/log.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', list);
router.get('/stats', stats);

export default router;

import { Router } from 'express';
import { getStatus, getQrCode, connect, disconnect } from '../controllers/whatsapp.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/status', getStatus);
router.get('/qr', getQrCode);
router.post('/connect', connect);
router.post('/disconnect', disconnect);

export default router;

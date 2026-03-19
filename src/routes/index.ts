import { Router } from 'express';
import authRoutes from './auth.routes';
import whatsappRoutes from './whatsapp.routes';
import contactRoutes from './contact.routes';
import messageRoutes from './message.routes';
import campaignRoutes from './campaign.routes';
import logRoutes from './log.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/whatsapp', whatsappRoutes);
router.use('/contacts', contactRoutes);
router.use('/messages', messageRoutes);
router.use('/campaigns', campaignRoutes);
router.use('/logs', logRoutes);

export default router;

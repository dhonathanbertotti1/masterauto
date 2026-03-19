import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env';
import { logger } from './config/logger';
import { swaggerSpec } from './config/swagger';
import { prisma } from './database/prisma';
import { whatsappService } from './services/whatsapp.service';

import routes from './routes';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware';

const app = express();

// ─────────────────────────────────────────────
// Security & parsing middleware
// ─────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: false, // allow Swagger UI
  }),
);

app.use(
  cors({
    origin: env.NODE_ENV === 'production' ? env.APP_URL : '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─────────────────────────────────────────────
// Docs
// ─────────────────────────────────────────────
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
app.get('/docs.json', (_req: express.Request, res: express.Response) => res.json(swaggerSpec));

// ─────────────────────────────────────────────
// Health check (no auth required)
// ─────────────────────────────────────────────
app.get('/health', async (_req: express.Request, res: express.Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      whatsapp: whatsappService.status,
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }
});

// ─────────────────────────────────────────────
// API Routes
// ─────────────────────────────────────────────
app.use('/api', routes);

// ─────────────────────────────────────────────
// Error handling
// ─────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ─────────────────────────────────────────────
// Start server
// ─────────────────────────────────────────────
async function bootstrap() {
  // Connect to database
  await prisma.$connect();
  logger.info('✅ Database connected');

  // Start Express
  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 Server running on port ${env.PORT}`);
    logger.info(`📚 Swagger docs: http://localhost:${env.PORT}/docs`);
    logger.info(`❤️  Health check: http://localhost:${env.PORT}/health`);
  });

  // Initialize WhatsApp (non-blocking — QR will be available via API)
  logger.info('Starting WhatsApp client...');
  whatsappService.initialize().catch((err) =>
    logger.error('WhatsApp initialization error', { err }),
  );

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await whatsappService.destroy();
      await prisma.$disconnect();
      logger.info('Server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  logger.error('Fatal startup error', { err });
  process.exit(1);
});

export default app;

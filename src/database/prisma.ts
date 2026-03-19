import { PrismaClient } from '@prisma/client';
import { logger } from '../config/logger';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

const logLevels =
  process.env['NODE_ENV'] === 'production'
    ? (['error', 'warn'] as const)
    : (['query', 'error', 'warn'] as const);

export const prisma =
  global.__prisma ||
  new PrismaClient({
    log: logLevels.map((level) => ({ emit: 'stdout' as const, level })),
    errorFormat: 'pretty',
  });

if (process.env['NODE_ENV'] !== 'production') {
  global.__prisma = prisma;
}

// Log Prisma client connection errors via process-level handler
process.on('unhandledRejection', (reason) => {
  if (reason instanceof Error && reason.message.includes('prisma')) {
    logger.error('Prisma unhandled error', { message: reason.message });
  }
});

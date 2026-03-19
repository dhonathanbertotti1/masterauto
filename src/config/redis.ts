import IORedis from 'ioredis';
import { env } from './env';
import { logger } from './logger';

export const redisConnection = new IORedis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null, // required by BullMQ
  enableReadyCheck: false,
});

redisConnection.on('connect', () => logger.info('✅ Redis connected'));
redisConnection.on('error', (err: Error) => logger.error('Redis error', { err: err.message }));

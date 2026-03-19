import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: `Rota não encontrada: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
): void {
  logger.error('Unhandled error', {
    message: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
  });

  // Known business errors → 400
  const knownErrors = [
    'already exists',
    'not found',
    'Invalid phone',
    'not connected',
    'not registered',
    'Invalid credentials',
  ];

  const isKnownError = knownErrors.some((e) =>
    err.message.toLowerCase().includes(e.toLowerCase()),
  );

  if (isKnownError) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  // Not-found style errors → 404
  if (err.message.includes('not found') || err.message.includes('Not found')) {
    res.status(404).json({ success: false, message: err.message });
    return;
  }

  // Default → 500
  res.status(500).json({
    success: false,
    message: process.env['NODE_ENV'] === 'production' ? 'Erro interno do servidor' : err.message,
  });
}

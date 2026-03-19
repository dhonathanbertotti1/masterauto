import { Request, Response, NextFunction } from 'express';
import { listLogs, getLogStats } from '../services/message.service';
import { LogStatus } from '@prisma/client';

/**
 * @swagger
 * tags:
 *   name: Logs
 *   description: Registros de mensagens enviadas
 */

/**
 * @swagger
 * /logs:
 *   get:
 *     summary: Listar logs de mensagens
 *     tags: [Logs]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, SENT, FAILED]
 *       - in: query
 *         name: phone
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *     responses:
 *       200:
 *         description: Lista de logs
 */
export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit, status, phone, from, to } = req.query;
    const result = await listLogs({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      status: status as LogStatus | undefined,
      phone: phone as string | undefined,
      from: from ? new Date(from as string) : undefined,
      to: to ? new Date(to as string) : undefined,
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /logs/stats:
 *   get:
 *     summary: Estatísticas gerais de envio
 *     tags: [Logs]
 *     responses:
 *       200:
 *         description: Estatísticas
 */
export async function stats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await getLogStats();
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

import { Request, Response, NextFunction } from 'express';
import * as messageService from '../services/message.service';

/**
 * @swagger
 * tags:
 *   name: Messages
 *   description: Envio de mensagens e logs
 */

/**
 * @swagger
 * /messages/send:
 *   post:
 *     summary: Enviar mensagem para um número
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [phone, message]
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "11999999999"
 *               message:
 *                 type: string
 *                 example: "Olá! Esta é uma mensagem de teste."
 *               contactId:
 *                 type: string
 *                 description: ID do contato (opcional)
 *     responses:
 *       200:
 *         description: Mensagem enviada com sucesso
 *       400:
 *         description: Dados inválidos
 *       503:
 *         description: WhatsApp não conectado
 */
export async function send(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await messageService.sendMessage(req.body);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

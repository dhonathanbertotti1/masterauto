import { Request, Response, NextFunction } from 'express';
import { whatsappService } from '../services/whatsapp.service';
import { logger } from '../config/logger';

/**
 * @swagger
 * tags:
 *   name: WhatsApp
 *   description: Gerenciamento da conexão WhatsApp
 */

/**
 * @swagger
 * /whatsapp/status:
 *   get:
 *     summary: Retorna o status atual da conexão WhatsApp
 *     tags: [WhatsApp]
 *     responses:
 *       200:
 *         description: Status da conexão
 */
export function getStatus(req: Request, res: Response): void {
  res.json({
    success: true,
    data: {
      status: whatsappService.status,
      connected: whatsappService.isConnected,
    },
  });
}

/**
 * @swagger
 * /whatsapp/qr:
 *   get:
 *     summary: Retorna o QR Code atual para autenticação
 *     tags: [WhatsApp]
 *     responses:
 *       200:
 *         description: QR Code em base64
 *       404:
 *         description: QR Code não disponível
 */
export function getQrCode(req: Request, res: Response): void {
  if (!whatsappService.qrCode) {
    res.status(404).json({
      success: false,
      message: 'QR Code não disponível. Status: ' + whatsappService.status,
    });
    return;
  }

  // Accept ?format=image to serve raw PNG
  if (req.query['format'] === 'image') {
    const base64Data = whatsappService.qrCode.replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    res.setHeader('Content-Type', 'image/png');
    res.send(buffer);
    return;
  }

  res.json({
    success: true,
    data: {
      qrCode: whatsappService.qrCode,
      qrString: whatsappService.qrString,
    },
  });
}

/**
 * @swagger
 * /whatsapp/connect:
 *   post:
 *     summary: Inicia/reinicia a conexão WhatsApp
 *     tags: [WhatsApp]
 *     responses:
 *       200:
 *         description: Conexão iniciada
 */
export async function connect(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Non-blocking — client initializes in background
    whatsappService.initialize().catch((err) =>
      logger.error('WhatsApp init error', { err }),
    );
    res.json({
      success: true,
      message: 'Conexão iniciada. Aguarde o QR Code em GET /whatsapp/qr',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /whatsapp/disconnect:
 *   post:
 *     summary: Desconecta e faz logout do WhatsApp
 *     tags: [WhatsApp]
 *     responses:
 *       200:
 *         description: Desconectado com sucesso
 */
export async function disconnect(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await whatsappService.logout();
    res.json({ success: true, message: 'WhatsApp desconectado' });
  } catch (err) {
    next(err);
  }
}

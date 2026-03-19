import { prisma } from '../database/prisma';
import { whatsappService } from './whatsapp.service';
import { normalizePhone, isValidPhone } from '../utils/phone.util';
import { logger } from '../config/logger';
import { LogStatus } from '@prisma/client';

export interface SendMessageDto {
  phone: string;
  message: string;
  contactId?: string;
}

export interface ListLogsQuery {
  page?: number;
  limit?: number;
  status?: LogStatus;
  phone?: string;
  from?: Date;
  to?: Date;
}

export async function sendMessage(dto: SendMessageDto) {
  if (!isValidPhone(dto.phone)) {
    throw new Error(`Invalid phone number: ${dto.phone}`);
  }

  const phone = normalizePhone(dto.phone);

  // Create a pending log entry
  const log = await prisma.messageLog.create({
    data: {
      phone,
      message: dto.message,
      contactId: dto.contactId,
      status: 'PENDING',
    },
  });

  try {
    const wamid = await whatsappService.sendMessage(phone, dto.message);

    await prisma.messageLog.update({
      where: { id: log.id },
      data: { status: 'SENT', wamid, sentAt: new Date() },
    });

    logger.info('Message sent successfully', { phone, wamid, logId: log.id });
    return { success: true, logId: log.id, wamid };
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error';

    await prisma.messageLog.update({
      where: { id: log.id },
      data: { status: 'FAILED', error },
    });

    logger.error('Failed to send message', { phone, error, logId: log.id });
    throw err;
  }
}

export async function listLogs(query: ListLogsQuery = {}) {
  const { page = 1, limit = 50, status, phone, from, to } = query;
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (status) where['status'] = status;
  if (phone) where['phone'] = { contains: normalizePhone(phone) };
  if (from || to) {
    where['createdAt'] = {};
    if (from) (where['createdAt'] as Record<string, unknown>)['gte'] = from;
    if (to) (where['createdAt'] as Record<string, unknown>)['lte'] = to;
  }

  const [logs, total] = await Promise.all([
    prisma.messageLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { contact: { select: { name: true } } },
    }),
    prisma.messageLog.count({ where }),
  ]);

  return {
    data: logs,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getLogStats() {
  const [total, sent, failed, pending] = await Promise.all([
    prisma.messageLog.count(),
    prisma.messageLog.count({ where: { status: 'SENT' } }),
    prisma.messageLog.count({ where: { status: 'FAILED' } }),
    prisma.messageLog.count({ where: { status: 'PENDING' } }),
  ]);
  return { total, sent, failed, pending };
}

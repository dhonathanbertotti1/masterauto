import { prisma } from '../database/prisma';
import { whatsappService } from './whatsapp.service';
import { logger } from '../config/logger';
import { sleepWithJitter } from '../utils/sleep.util';
import { CampaignStatus } from '@prisma/client';

export interface CreateCampaignDto {
  name: string;
  message: string;
  intervalSeconds?: number;
  scheduledAt?: Date;
}

export interface AddContactsToCampaignDto {
  contactIds?: string[];
  tags?: string[];
}

// Track running campaign timers: campaignId -> timer reference
const runningCampaigns = new Map<string, ReturnType<typeof setTimeout> | null>();

// ─────────────────────────────────────────────
// CRUD
// ─────────────────────────────────────────────
export async function createCampaign(dto: CreateCampaignDto) {
  return prisma.campaign.create({
    data: {
      name: dto.name,
      message: dto.message,
      intervalSeconds: dto.intervalSeconds ?? 30,
      scheduledAt: dto.scheduledAt,
    },
  });
}

export async function listCampaigns() {
  return prisma.campaign.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { campaignContacts: true } },
    },
  });
}

export async function getCampaignById(id: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: {
      campaignContacts: {
        include: { contact: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
  if (!campaign) throw new Error('Campaign not found');
  return campaign;
}

export async function updateCampaign(id: string, dto: Partial<CreateCampaignDto>) {
  await getCampaignById(id);
  return prisma.campaign.update({ where: { id }, data: dto });
}

export async function deleteCampaign(id: string) {
  await getCampaignById(id);
  return prisma.campaign.delete({ where: { id } });
}

// ─────────────────────────────────────────────
// Manage contacts in campaign
// ─────────────────────────────────────────────
export async function addContactsToCampaign(
  campaignId: string,
  dto: AddContactsToCampaignDto,
) {
  const campaign = await getCampaignById(campaignId);
  if (campaign.status !== 'DRAFT' && campaign.status !== 'PAUSED') {
    throw new Error('Can only add contacts to DRAFT or PAUSED campaigns');
  }

  const contactIds = new Set<string>(dto.contactIds ?? []);

  // Resolve by tags
  if (dto.tags && dto.tags.length > 0) {
    const tagContacts = await prisma.contact.findMany({
      where: { tags: { hasSome: dto.tags }, active: true },
      select: { id: true },
    });
    tagContacts.forEach((c: { id: string }) => contactIds.add(c.id));
  }

  if (contactIds.size === 0) {
    throw new Error('No contacts provided or found for given tags');
  }

  const data = Array.from(contactIds).map((contactId) => ({ campaignId, contactId }));

  await prisma.campaignContact.createMany({ data, skipDuplicates: true });

  return getCampaignById(campaignId);
}

export async function removeContactFromCampaign(campaignId: string, contactId: string) {
  return prisma.campaignContact.deleteMany({ where: { campaignId, contactId } });
}

// ─────────────────────────────────────────────
// Start / Pause / Cancel
// ─────────────────────────────────────────────
export async function startCampaign(id: string) {
  const campaign = await getCampaignById(id);

  if (campaign.status === 'RUNNING') {
    throw new Error('Campaign is already running');
  }

  if (campaign.status === 'FINISHED' || campaign.status === 'CANCELLED') {
    throw new Error(`Cannot start a ${campaign.status} campaign`);
  }

  if (!whatsappService.isConnected) {
    throw new Error('WhatsApp is not connected. Scan QR Code first.');
  }

  await prisma.campaign.update({
    where: { id },
    data: { status: 'RUNNING', startedAt: new Date(), pausedAt: null },
  });

  // Run the campaign loop in background (non-blocking)
  runCampaignLoop(id).catch((err) =>
    logger.error('Campaign loop error', { campaignId: id, err }),
  );

  logger.info('Campaign started', { campaignId: id });
  return getCampaignById(id);
}

export async function pauseCampaign(id: string) {
  const campaign = await getCampaignById(id);

  if (campaign.status !== 'RUNNING') {
    throw new Error('Campaign is not running');
  }

  await prisma.campaign.update({
    where: { id },
    data: { status: 'PAUSED', pausedAt: new Date() },
  });

  // Cancel the scheduled timer if exists
  const timer = runningCampaigns.get(id);
  if (timer) {
    clearTimeout(timer);
    runningCampaigns.delete(id);
  }

  logger.info('Campaign paused', { campaignId: id });
  return getCampaignById(id);
}

export async function cancelCampaign(id: string) {
  const campaign = await getCampaignById(id);

  if (campaign.status === 'FINISHED' || campaign.status === 'CANCELLED') {
    throw new Error(`Campaign is already ${campaign.status}`);
  }

  await prisma.campaign.update({
    where: { id },
    data: { status: 'CANCELLED' },
  });

  const timer = runningCampaigns.get(id);
  if (timer) {
    clearTimeout(timer);
    runningCampaigns.delete(id);
  }

  logger.info('Campaign cancelled', { campaignId: id });
  return getCampaignById(id);
}

// ─────────────────────────────────────────────
// Campaign send loop (sequential with interval)
// ─────────────────────────────────────────────
async function runCampaignLoop(campaignId: string): Promise<void> {
  logger.info('Campaign loop started', { campaignId });

  while (true) {
    // Reload campaign from DB on each iteration to respect pause/cancel
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign || campaign.status !== 'RUNNING') {
      logger.info('Campaign loop stopped', {
        campaignId,
        status: campaign?.status ?? 'NOT_FOUND',
      });
      break;
    }

    // Get next pending contact
    const pendingEntry = await prisma.campaignContact.findFirst({
      where: { campaignId, status: 'PENDING' },
      include: { contact: true },
      orderBy: { createdAt: 'asc' },
    });

    if (!pendingEntry) {
      // All contacts processed
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: 'FINISHED', finishedAt: new Date() },
      });
      runningCampaigns.delete(campaignId);
      logger.info('Campaign finished — all contacts processed', { campaignId });
      break;
    }

    const { contact } = pendingEntry;

    if (!contact.active) {
      // Skip inactive contacts
      await prisma.campaignContact.update({
        where: { id: pendingEntry.id },
        data: { status: 'SKIPPED' },
      });
      continue;
    }

    // Attempt to send
    try {
      if (!whatsappService.isConnected) {
        throw new Error('WhatsApp disconnected');
      }

      const wamid = await whatsappService.sendMessage(contact.phone, campaign.message);

      await Promise.all([
        prisma.campaignContact.update({
          where: { id: pendingEntry.id },
          data: { status: 'SENT', sentAt: new Date() },
        }),
        prisma.messageLog.create({
          data: {
            phone: contact.phone,
            message: campaign.message,
            contactId: contact.id,
            status: 'SENT',
            wamid,
            sentAt: new Date(),
          },
        }),
      ]);

      logger.info('Campaign message sent', {
        campaignId,
        phone: contact.phone,
        wamid,
      });
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Unknown error';

      await Promise.all([
        prisma.campaignContact.update({
          where: { id: pendingEntry.id },
          data: { status: 'FAILED', error },
        }),
        prisma.messageLog.create({
          data: {
            phone: contact.phone,
            message: campaign.message,
            contactId: contact.id,
            status: 'FAILED',
            error,
          },
        }),
      ]);

      logger.error('Campaign message failed', { campaignId, phone: contact.phone, error });
    }

    // Wait interval with ±5s human-like jitter before next message
    await sleepWithJitter(campaign.intervalSeconds * 1000, 5000);
  }
}

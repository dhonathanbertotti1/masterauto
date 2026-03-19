import { Request, Response, NextFunction } from 'express';
import * as campaignService from '../services/campaign.service';

/**
 * @swagger
 * tags:
 *   name: Campaigns
 *   description: Gerenciamento de campanhas de envio
 */

/**
 * @swagger
 * /campaigns:
 *   post:
 *     summary: Criar nova campanha
 *     tags: [Campaigns]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, message]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Promoção de Verão"
 *               message:
 *                 type: string
 *                 example: "Olá {nome}! Aproveite nossa promoção especial!"
 *               intervalSeconds:
 *                 type: integer
 *                 default: 30
 *                 description: Intervalo em segundos entre cada envio
 *               scheduledAt:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Campanha criada
 */
export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.createCampaign(req.body);
    res.status(201).json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns:
 *   get:
 *     summary: Listar campanhas
 *     tags: [Campaigns]
 *     responses:
 *       200:
 *         description: Lista de campanhas
 */
export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaigns = await campaignService.listCampaigns();
    res.json({ success: true, data: campaigns });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns/{id}:
 *   get:
 *     summary: Buscar campanha por ID com contatos
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Dados da campanha
 */
export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.getCampaignById(req.params['id']!);
    res.json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns/{id}:
 *   put:
 *     summary: Atualizar campanha
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               message: { type: string }
 *               intervalSeconds: { type: integer }
 *     responses:
 *       200:
 *         description: Campanha atualizada
 */
export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.updateCampaign(req.params['id']!, req.body);
    res.json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns/{id}:
 *   delete:
 *     summary: Excluir campanha
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Campanha excluída
 */
export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await campaignService.deleteCampaign(req.params['id']!);
    res.json({ success: true, message: 'Campanha excluída' });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns/{id}/contacts:
 *   post:
 *     summary: Adicionar contatos à campanha (por ID ou por tag)
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               contactIds:
 *                 type: array
 *                 items: { type: string }
 *               tags:
 *                 type: array
 *                 items: { type: string }
 *     responses:
 *       200:
 *         description: Contatos adicionados
 */
export async function addContacts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.addContactsToCampaign(req.params['id']!, req.body);
    res.json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns/{id}/contacts/{contactId}:
 *   delete:
 *     summary: Remover contato de uma campanha
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: contactId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Contato removido da campanha
 */
export async function removeContact(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await campaignService.removeContactFromCampaign(req.params['id']!, req.params['contactId']!);
    res.json({ success: true, message: 'Contato removido da campanha' });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns/{id}/start:
 *   post:
 *     summary: Iniciar envio da campanha
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Campanha iniciada
 */
export async function start(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.startCampaign(req.params['id']!);
    res.json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns/{id}/pause:
 *   post:
 *     summary: Pausar envio da campanha
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Campanha pausada
 */
export async function pause(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.pauseCampaign(req.params['id']!);
    res.json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /campaigns/{id}/cancel:
 *   post:
 *     summary: Cancelar campanha
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Campanha cancelada
 */
export async function cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.cancelCampaign(req.params['id']!);
    res.json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

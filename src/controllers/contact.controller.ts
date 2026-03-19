import { Request, Response, NextFunction } from 'express';
import * as contactService from '../services/contact.service';

/**
 * @swagger
 * tags:
 *   name: Contacts
 *   description: Gerenciamento de contatos
 */

/**
 * @swagger
 * /contacts:
 *   post:
 *     summary: Criar novo contato
 *     tags: [Contacts]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, phone]
 *             properties:
 *               name:
 *                 type: string
 *               phone:
 *                 type: string
 *                 example: "11999999999"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Contato criado
 */
export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const contact = await contactService.createContact(req.body);
    res.status(201).json({ success: true, data: contact });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /contacts:
 *   get:
 *     summary: Listar contatos
 *     tags: [Contacts]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: tag
 *         schema: { type: string }
 *       - in: query
 *         name: active
 *         schema: { type: boolean }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Lista de contatos
 */
export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit, tag, active, search } = req.query;
    const result = await contactService.listContacts({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      tag: tag as string | undefined,
      active: active !== undefined ? active === 'true' : undefined,
      search: search as string | undefined,
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /contacts/{id}:
 *   get:
 *     summary: Buscar contato por ID
 *     tags: [Contacts]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Contato encontrado
 *       404:
 *         description: Contato não encontrado
 */
export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const contact = await contactService.getContactById(req.params['id']!);
    res.json({ success: true, data: contact });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /contacts/{id}:
 *   put:
 *     summary: Atualizar contato
 *     tags: [Contacts]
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
 *               phone: { type: string }
 *               tags: { type: array, items: { type: string } }
 *               active: { type: boolean }
 *     responses:
 *       200:
 *         description: Contato atualizado
 */
export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const contact = await contactService.updateContact(req.params['id']!, req.body);
    res.json({ success: true, data: contact });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /contacts/{id}:
 *   delete:
 *     summary: Remover contato
 *     tags: [Contacts]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Contato removido
 */
export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await contactService.deleteContact(req.params['id']!);
    res.json({ success: true, message: 'Contato removido' });
  } catch (err) {
    next(err);
  }
}

/**
 * @swagger
 * /contacts/tags:
 *   get:
 *     summary: Listar todas as tags existentes
 *     tags: [Contacts]
 *     responses:
 *       200:
 *         description: Lista de tags
 */
export async function getTags(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tags = await contactService.getAllActiveTags();
    res.json({ success: true, data: tags });
  } catch (err) {
    next(err);
  }
}

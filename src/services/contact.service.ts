import { prisma } from '../database/prisma';
import { normalizePhone, isValidPhone } from '../utils/phone.util';

export interface CreateContactDto {
  name: string;
  phone: string;
  tags?: string[];
  notes?: string;
  active?: boolean;
}

export interface UpdateContactDto {
  name?: string;
  phone?: string;
  tags?: string[];
  notes?: string;
  active?: boolean;
}

export interface ListContactsQuery {
  page?: number;
  limit?: number;
  tag?: string;
  active?: boolean;
  search?: string;
}

export async function createContact(dto: CreateContactDto) {
  if (!isValidPhone(dto.phone)) {
    throw new Error(`Invalid phone number: ${dto.phone}`);
  }

  const normalizedPhone = normalizePhone(dto.phone);

  const existing = await prisma.contact.findUnique({ where: { phone: normalizedPhone } });
  if (existing) {
    throw new Error(`Contact with phone ${normalizedPhone} already exists`);
  }

  return prisma.contact.create({
    data: {
      name: dto.name,
      phone: normalizedPhone,
      tags: dto.tags ?? [],
      notes: dto.notes,
      active: dto.active ?? true,
    },
  });
}

export async function listContacts(query: ListContactsQuery = {}) {
  const { page = 1, limit = 50, tag, active, search } = query;
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};

  if (active !== undefined) where['active'] = active;
  if (tag) where['tags'] = { has: tag };
  if (search) {
    where['OR'] = [
      { name: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search } },
    ];
  }

  const [contacts, total] = await Promise.all([
    prisma.contact.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.contact.count({ where }),
  ]);

  return {
    data: contacts,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getContactById(id: string) {
  const contact = await prisma.contact.findUnique({ where: { id } });
  if (!contact) throw new Error('Contact not found');
  return contact;
}

export async function updateContact(id: string, dto: UpdateContactDto) {
  await getContactById(id); // ensure exists

  const data: Record<string, unknown> = { ...dto };

  if (dto.phone) {
    if (!isValidPhone(dto.phone)) throw new Error(`Invalid phone number: ${dto.phone}`);
    data['phone'] = normalizePhone(dto.phone);
  }

  return prisma.contact.update({ where: { id }, data });
}

export async function deleteContact(id: string) {
  await getContactById(id);
  return prisma.contact.delete({ where: { id } });
}

export async function getContactsByTag(tag: string) {
  return prisma.contact.findMany({
    where: { tags: { has: tag }, active: true },
  });
}

export async function getAllActiveTags(): Promise<string[]> {
  const contacts = await prisma.contact.findMany({
    where: { active: true },
    select: { tags: true },
  });
  const tagSet = new Set<string>();
  contacts.forEach((c: { tags: string[] }) => c.tags.forEach((t: string) => tagSet.add(t)));
  return Array.from(tagSet).sort();
}

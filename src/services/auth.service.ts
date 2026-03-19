import bcrypt from 'bcryptjs';
import { prisma } from '../database/prisma';
import { signToken } from '../utils/jwt.util';
import { logger } from '../config/logger';

export interface LoginDto {
  email: string;
  password: string;
}

export async function loginUser(dto: LoginDto) {
  const user = await prisma.user.findUnique({ where: { email: dto.email } });

  if (!user || !user.active) {
    throw new Error('Invalid credentials');
  }

  const passwordMatch = await bcrypt.compare(dto.password, user.password);
  if (!passwordMatch) {
    throw new Error('Invalid credentials');
  }

  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  logger.info('User logged in', { userId: user.id, email: user.email });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function getUserById(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
  });

  if (!user || !user.active) {
    throw new Error('User not found');
  }

  return user;
}

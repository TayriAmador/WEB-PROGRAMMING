import bycrypt from 'bcrypt';
import { prisma } from '../config/database.js';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export async function registerUser(input: RegisterInput) {
  const { name, email, password } = input;
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new Error('EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await bycrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
    },
    select: {
      //datos que devuelve prisma, sin contraseña
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });
  return user;
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user) {
    throw new Error('INVALID_CREDENTIALS');
  }
  const passwordMatches = await bycrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new Error('INVALID_CREDENTIALS');
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

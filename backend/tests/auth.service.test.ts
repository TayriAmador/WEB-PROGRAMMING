import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findUnique, create, hash, compare } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  hash: vi.fn(),
  compare: vi.fn(),
}));

vi.mock('../src/config/database.js', () => ({
  prisma: {
    user: {
      findUnique,
      create,
    },
  },
}));

vi.mock('bcrypt', () => ({
  default: {
    hash,
    compare,
  },
}));

import { loginUser, registerUser } from '../src/services/auth.service.js';

describe('Auth service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('registerUser', () => {
    it('registers a user and hashes the password', async () => {
      findUnique.mockResolvedValue(null);
      hash.mockResolvedValue('hashed-password');

      const user = {
        id: 1,
        name: 'Tayri',
        email: 'tayri@example.com',
        createdAt: new Date(),
      };

      create.mockResolvedValue(user);

      const result = await registerUser({
        name: 'Tayri',
        email: 'tayri@example.com',
        password: 'password123',
      });

      expect(findUnique).toHaveBeenCalledWith({
        where: { email: 'tayri@example.com' },
      });

      expect(hash).toHaveBeenCalledWith('password123', 12);

      expect(create).toHaveBeenCalledWith({
        data: {
          name: 'Tayri',
          email: 'tayri@example.com',
          passwordHash: 'hashed-password',
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });

      expect(result).toEqual(user);
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('rejects an email that is already registered', async () => {
      findUnique.mockResolvedValue({
        id: 1,
        email: 'tayri@example.com',
      });

      await expect(
        registerUser({
          name: 'Tayri',
          email: 'tayri@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow('EMAIL_ALREADY_EXISTS');

      expect(create).not.toHaveBeenCalled();
      expect(hash).not.toHaveBeenCalled();
    });
  });

  describe('loginUser', () => {
    it('logs in a user with valid credentials', async () => {
      const user = {
        id: 1,
        name: 'Tayri',
        email: 'tayri@example.com',
        passwordHash: 'hashed-password',
        createdAt: new Date(),
      };

      findUnique.mockResolvedValue(user);
      compare.mockResolvedValue(true);

      const result = await loginUser('TAYRI@example.com', 'password123');

      expect(findUnique).toHaveBeenCalledWith({
        where: { email: 'tayri@example.com' },
      });

      expect(compare).toHaveBeenCalledWith('password123', 'hashed-password');

      expect(result).toEqual({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      });

      expect(result).not.toHaveProperty('passwordHash');
    });

    it('rejects an email that does not exist', async () => {
      findUnique.mockResolvedValue(null);

      await expect(loginUser('unknown@example.com', 'password123')).rejects.toThrow(
        'INVALID_CREDENTIALS',
      );

      expect(compare).not.toHaveBeenCalled();
    });

    it('rejects an incorrect password', async () => {
      findUnique.mockResolvedValue({
        id: 1,
        email: 'tayri@example.com',
        passwordHash: 'hashed-password',
      });

      compare.mockResolvedValue(false);

      await expect(loginUser('tayri@example.com', 'wrong-password')).rejects.toThrow(
        'INVALID_CREDENTIALS',
      );
    });
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';

const { registerUser, loginUser, findUnique } = vi.hoisted(() => ({
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  findUnique: vi.fn(),
}));

vi.mock('../src/services/auth.service.js', () => ({
  registerUser,
  loginUser,
}));

vi.mock('../src/config/database.js', () => ({
  prisma: {
    user: {
      findUnique,
    },
  },
}));

import { register, login, logout, getSession } from '../src/controllers/auth.controller.js';

function makeRequest(data: Record<string, unknown> = {}) {
  const session = {
    userId: undefined as number | undefined,
    save: vi.fn((callback: (error?: Error | null) => void) => callback(null)),
    regenerate: vi.fn((callback: (error?: Error | null) => void) => callback(null)),
    destroy: vi.fn((callback: (error?: Error | null) => void) => callback(null)),
  };

  return {
    body: {},
    params: {},
    query: {},
    session,
    ...data,
  } as unknown as Request;
}

function makeResponse() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    clearCookie: vi.fn().mockReturnThis(),
  };
}

describe('Auth controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('register', () => {
    it('registers a user and creates a session', async () => {
      const user = {
        id: 1,
        name: 'Tayri',
        email: 'tayri@example.com',
      };

      registerUser.mockResolvedValue(user);

      const req = makeRequest({
        body: {
          name: ' Tayri ',
          email: ' TAYRI@example.com ',
          password: 'password123',
        },
      });

      const res = makeResponse();

      await register(req, res as unknown as Response);

      expect(registerUser).toHaveBeenCalledWith({
        name: 'Tayri',
        email: 'tayri@example.com',
        password: 'password123',
      });

      expect(req.session.userId).toBe(1);
      expect(req.session.save).toHaveBeenCalledOnce();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ user });
    });

    it('rejects missing registration fields', async () => {
      const req = makeRequest({
        body: {
          name: '',
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      const res = makeResponse();

      await register(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(registerUser).not.toHaveBeenCalled();
    });

    it('rejects fields that are not strings', async () => {
      const req = makeRequest({
        body: {
          name: 123,
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      const res = makeResponse();

      await register(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(registerUser).not.toHaveBeenCalled();
    });

    it('rejects passwords shorter than eight characters', async () => {
      const req = makeRequest({
        body: {
          name: 'Tayri',
          email: 'tayri@example.com',
          password: '1234567',
        },
      });

      const res = makeResponse();

      await register(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(registerUser).not.toHaveBeenCalled();
    });

    it('returns 409 when the email is already registered', async () => {
      registerUser.mockRejectedValue(new Error('EMAIL_ALREADY_EXISTS'));

      const req = makeRequest({
        body: {
          name: 'Tayri',
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      const res = makeResponse();

      await register(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({
        message: 'This email is already registered',
      });
    });

    it('returns 500 when the session cannot be saved', async () => {
      registerUser.mockResolvedValue({
        id: 1,
        name: 'Tayri',
        email: 'tayri@example.com',
      });

      const req = makeRequest({
        body: {
          name: 'Tayri',
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      req.session.save.mockImplementation((callback) => callback(new Error('Session error')));

      const res = makeResponse();

      await register(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Could not create session',
      });
    });

    it('returns 500 when registration fails unexpectedly', async () => {
      registerUser.mockRejectedValue(new Error('Database error'));

      const req = makeRequest({
        body: {
          name: 'Tayri',
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      const res = makeResponse();

      await register(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('login', () => {
    it('logs in a user and creates a session', async () => {
      const user = {
        id: 1,
        name: 'Tayri',
        email: 'tayri@example.com',
      };

      loginUser.mockResolvedValue(user);

      const req = makeRequest({
        body: {
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      const res = makeResponse();

      await login(req, res as unknown as Response);

      expect(loginUser).toHaveBeenCalledWith('tayri@example.com', 'password123');

      expect(req.session.regenerate).toHaveBeenCalledOnce();
      expect(req.session.userId).toBe(1);
      expect(req.session.save).toHaveBeenCalledOnce();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ user });
    });

    it('rejects missing login fields', async () => {
      const req = makeRequest({
        body: {
          email: '',
          password: 'password123',
        },
      });

      const res = makeResponse();

      await login(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(loginUser).not.toHaveBeenCalled();
    });

    it('returns 401 for invalid credentials', async () => {
      loginUser.mockRejectedValue(new Error('INVALID_CREDENTIALS'));

      const req = makeRequest({
        body: {
          email: 'tayri@example.com',
          password: 'wrong-password',
        },
      });

      const res = makeResponse();

      await login(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Invalid email or password',
      });
    });

    it('returns 500 when session regeneration fails', async () => {
      loginUser.mockResolvedValue({
        id: 1,
        name: 'Tayri',
        email: 'tayri@example.com',
      });

      const req = makeRequest({
        body: {
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      req.session.regenerate.mockImplementation((callback) =>
        callback(new Error('Regeneration error')),
      );

      const res = makeResponse();

      await login(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Could not create the session',
      });
    });

    it('returns 500 when the session cannot be saved', async () => {
      loginUser.mockResolvedValue({
        id: 1,
        name: 'Tayri',
        email: 'tayri@example.com',
      });

      const req = makeRequest({
        body: {
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      req.session.save.mockImplementation((callback) => callback(new Error('Save error')));

      const res = makeResponse();

      await login(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Could not save the session',
      });
    });

    it('returns 500 when login fails unexpectedly', async () => {
      loginUser.mockRejectedValue(new Error('Database error'));

      const req = makeRequest({
        body: {
          email: 'tayri@example.com',
          password: 'password123',
        },
      });

      const res = makeResponse();

      await login(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('logout', () => {
    it('destroys the session and clears the cookie', () => {
      const req = makeRequest();
      const res = makeResponse();

      logout(req, res as unknown as Response);

      expect(req.session.destroy).toHaveBeenCalledOnce();
      expect(res.clearCookie).toHaveBeenCalledWith('movie_collection.sid', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('returns 500 when the session cannot be destroyed', () => {
      const req = makeRequest();

      req.session.destroy.mockImplementation((callback) => callback(new Error('Destroy error')));

      const res = makeResponse();

      logout(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.clearCookie).not.toHaveBeenCalled();
    });
  });

  describe('getSession', () => {
    it('returns 401 when there is no active session', async () => {
      const req = makeRequest();
      const res = makeResponse();

      await getSession(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(findUnique).not.toHaveBeenCalled();
    });

    it('returns the authenticated user without the password hash', async () => {
      const user = {
        id: 1,
        name: 'Tayri',
        email: 'tayri@example.com',
        createdAt: new Date(),
      };

      findUnique.mockResolvedValue(user);

      const req = makeRequest({
        session: {
          userId: 1,
          destroy: vi.fn(),
        },
      });

      const res = makeResponse();

      await getSession(req, res as unknown as Response);

      expect(findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ user });
    });

    it('returns 401 and destroys the session if the user no longer exists', async () => {
      findUnique.mockResolvedValue(null);

      const destroy = vi.fn();

      const req = makeRequest({
        session: {
          userId: 1,
          destroy,
        },
      });

      const res = makeResponse();

      await getSession(req, res as unknown as Response);

      expect(destroy).toHaveBeenCalledOnce();
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('returns 500 when the database query fails', async () => {
      findUnique.mockRejectedValue(new Error('Database error'));

      const req = makeRequest({
        session: {
          userId: 1,
          destroy: vi.fn(),
        },
      });

      const res = makeResponse();

      await getSession(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});

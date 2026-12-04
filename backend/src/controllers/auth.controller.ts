import type { Request, Response } from 'express';
import { registerUser } from '../services/auth.service.js';
import { loginUser } from '../services/auth.service.js';
import { prisma } from '../config/database.js';

export async function register(req: Request, res: Response) {
  try {
    console.log('Request body:', req.body);
    const { name, email, password } = req.body ?? {};

    if (
      typeof name != 'string' ||
      typeof email != 'string' ||
      typeof password != 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters',
      });
    }
    const user = await registerUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });
    req.session.userId = user.id;
    req.session.save((error) => {
      if (error) {
        return res.status(500).json({
          message: 'Could not create session',
        });
      }
      return res.status(201).json({ user });
    });
  } catch (error) {
    if (error instanceof Error && error.message == 'EMAIL_ALREADY_EXISTS') {
      return res.status(409).json({
        message: 'This email is already registered',
      });
    }
    console.error(error);
    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email != 'string' || typeof password != 'string' || !email.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await loginUser(email, password);

    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({ message: 'Could not create the session' });
      }
      req.session.userId = user.id;
      req.session.save((error) => {
        if (error) {
          return res.status(500).json({ message: 'Could not save the session' });
        }
        return res.status(200).json({ user });
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'INVALID_CREDENTIALS') {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    console.error(error);
    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

export function logout(req: Request, res: Response) {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: 'Could not log out',
      });
    }

    res.clearCookie('movie_collection.sid', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    return res.status(200).json({
      message: 'Logged out successfully',
    });
  });
}

export async function getSession(req: Request, res: Response) {
  try {
    // Check whether there is an authenticated user
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Not authenticated',
      });
    }

    // Find the user in the database
    const user = await prisma.user.findUnique({
      where: {
        id: req.session.userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    // Check whether the user still exists
    if (!user) {
      req.session.destroy(() => {});
      return res.status(401).json({
        message: 'Not authenticated',
      });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

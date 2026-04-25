import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { signToken } from '../lib/auth.js';
import { ApiError, asyncHandler, ok } from '../lib/api.js';
import { authenticate } from '../middleware/authenticate.js';
import { serializeUser } from '../lib/serializers.js';

const router = express.Router();

const validateCredentials = (username, password) => {
  if (typeof username !== 'string' || username.trim().length < 3) {
    throw new ApiError(400, 'INVALID_USERNAME', 'Username must be at least 3 characters');
  }

  if (typeof password !== 'string' || password.length < 6) {
    throw new ApiError(400, 'INVALID_PASSWORD', 'Password must be at least 6 characters');
  }
};

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { username, password } = req.body ?? {};
    validateCredentials(username, password);

    const normalizedUsername = username.trim();
    const existingUser = await prisma.user.findUnique({
      where: { username: normalizedUsername },
    });

    if (existingUser) {
      throw new ApiError(409, 'USERNAME_TAKEN', 'Username is already in use');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        username: normalizedUsername,
        passwordHash,
      },
    });

    ok(
      res,
      {
        token: signToken(user),
        user: serializeUser(user),
      },
      201
    );
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username, password } = req.body ?? {};
    validateCredentials(username, password);

    const user = await prisma.user.findUnique({
      where: { username: username.trim() },
    });

    if (!user) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
    }

    ok(res, {
      token: signToken(user),
      user: serializeUser(user),
    });
  })
);

router.post(
  '/refresh',
  authenticate,
  asyncHandler(async (req, res) => {
    ok(res, {
      token: signToken(req.user),
      user: req.user,
    });
  })
);

export default router;

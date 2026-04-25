import express from 'express';
import { prisma } from '../lib/prisma.js';
import { ApiError, asyncHandler, ok } from '../lib/api.js';
import { authenticate } from '../middleware/authenticate.js';
import { serializeUser } from '../lib/serializers.js';

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      orderBy: { username: 'asc' },
      select: {
        id: true,
        username: true,
      },
    });

    ok(res, {
      users: users.map(serializeUser),
    });
  })
);

router.get(
  '/:userId',
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.params.userId },
      select: {
        id: true,
        username: true,
      },
    });

    if (!user) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
    }

    ok(res, serializeUser(user));
  })
);

export default router;

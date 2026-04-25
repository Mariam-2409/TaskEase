import express from 'express';
import { prisma } from '../lib/prisma.js';
import { ApiError, asyncHandler, ok } from '../lib/api.js';
import { authenticate } from '../middleware/authenticate.js';

const router = express.Router();

router.use(authenticate);

router.post(
  '/upload',
  asyncHandler(async (req, res) => {
    const { publicKeyBase64, keyVersion } = req.body ?? {};

    if (typeof publicKeyBase64 !== 'string' || publicKeyBase64.trim().length === 0) {
      throw new ApiError(400, 'INVALID_PUBLIC_KEY', 'publicKeyBase64 is required');
    }

    const savedKey = await prisma.publicKey.upsert({
      where: { userId: req.user.id },
      update: {
        publicKey: publicKeyBase64.trim(),
        keyVersion: Number.isInteger(keyVersion) ? keyVersion : 1,
      },
      create: {
        userId: req.user.id,
        publicKey: publicKeyBase64.trim(),
        keyVersion: Number.isInteger(keyVersion) ? keyVersion : 1,
      },
    });

    ok(res, {
      userId: req.user.id,
      publicKey: savedKey.publicKey,
      keyVersion: savedKey.keyVersion,
      createdAt: savedKey.createdAt.toISOString(),
    });
  })
);

router.get(
  '/:userId',
  asyncHandler(async (req, res) => {
    const publicKey = await prisma.publicKey.findUnique({
      where: { userId: req.params.userId },
    });

    if (!publicKey) {
      throw new ApiError(404, 'PUBLIC_KEY_NOT_FOUND', 'Public key not found for this user');
    }

    ok(res, {
      publicKey: publicKey.publicKey,
      createdAt: publicKey.createdAt.toISOString(),
    });
  })
);

export default router;

import express from 'express';
import { prisma } from '../lib/prisma.js';
import { normalizeConversationPair } from '../lib/pair.js';
import { ApiError, asyncHandler, ok } from '../lib/api.js';
import { authenticate } from '../middleware/authenticate.js';
import { serializeConversation } from '../lib/serializers.js';

const router = express.Router();

const conversationInclude = {
  user1: {
    select: {
      id: true,
      username: true,
    },
  },
  user2: {
    select: {
      id: true,
      username: true,
    },
  },
  messages: {
    orderBy: {
      createdAt: 'desc',
    },
    take: 1,
  },
};

router.use(authenticate);

router.post(
  '/start',
  asyncHandler(async (req, res) => {
    const { recipientId } = req.body ?? {};

    if (typeof recipientId !== 'string' || recipientId.trim().length === 0) {
      throw new ApiError(400, 'INVALID_RECIPIENT', 'recipientId is required');
    }

    if (recipientId === req.user.id) {
      throw new ApiError(400, 'SELF_CONVERSATION', 'Cannot start a conversation with yourself');
    }

    const recipient = await prisma.user.findUnique({
      where: { id: recipientId },
      select: {
        id: true,
        username: true,
      },
    });

    if (!recipient) {
      throw new ApiError(404, 'RECIPIENT_NOT_FOUND', 'Recipient not found');
    }

    const [user1Id, user2Id] = normalizeConversationPair(req.user.id, recipientId);
    const existingConversation = await prisma.conversation.findUnique({
      where: {
        user1Id_user2Id: {
          user1Id,
          user2Id,
        },
      },
      select: {
        id: true,
      },
    });

    const conversation = await prisma.conversation.upsert({
      where: {
        user1Id_user2Id: {
          user1Id,
          user2Id,
        },
      },
      update: {},
      create: {
        user1Id,
        user2Id,
      },
      include: conversationInclude,
    });

    ok(res, serializeConversation(conversation, req.user.id), existingConversation ? 200 : 201);
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ user1Id: req.user.id }, { user2Id: req.user.id }],
      },
      orderBy: [{ lastMessageAt: 'desc' }, { createdAt: 'desc' }],
      include: conversationInclude,
    });

    ok(res, {
      conversations: conversations.map((conversation) =>
        serializeConversation(conversation, req.user.id)
      ),
    });
  })
);

router.get(
  '/:conversationId',
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.conversationId },
      include: conversationInclude,
    });

    if (!conversation) {
      throw new ApiError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found');
    }

    if (conversation.user1Id !== req.user.id && conversation.user2Id !== req.user.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this conversation');
    }

    ok(res, serializeConversation(conversation, req.user.id));
  })
);

export default router;

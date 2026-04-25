import express from 'express';
import { ApiError, asyncHandler, ok } from '../lib/api.js';
import { prisma } from '../lib/prisma.js';
import { serializeMessage } from '../lib/serializers.js';
import { authenticate } from '../middleware/authenticate.js';

const router = express.Router();
console.log("🔥 MESSAGE ROUTES LOADED");
const getConversationForUser = async (conversationId, userId) => {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });

  if (!conversation) {
    throw new ApiError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found');
  }

  if (conversation.user1Id !== userId && conversation.user2Id !== userId) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this conversation');
  }

  return conversation;
};

router.use(authenticate);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { conversationId, recipientId, payload } = req.body ?? {};
    console.log("🔥 POST /messages HIT");
    if (typeof conversationId !== 'string' || !conversationId) {
      throw new ApiError(400, 'INVALID_CONVERSATION', 'conversationId is required');
    }

    if (typeof recipientId !== 'string' || !recipientId) {
      throw new ApiError(400, 'INVALID_RECIPIENT', 'recipientId is required');
    }

    if (!payload || typeof payload !== 'object') {
      throw new ApiError(400, 'INVALID_PAYLOAD', 'payload is required');
    }

    const conversation = await getConversationForUser(conversationId, req.user.id);
    const otherParticipantId =
      conversation.user1Id === req.user.id ? conversation.user2Id : conversation.user1Id;

    if (recipientId !== otherParticipantId) {
      throw new ApiError(400, 'RECIPIENT_MISMATCH', 'recipientId does not match conversation');
    }

    const sentAt = Number(payload.sentAt);
    const createdAt = Number.isFinite(sentAt) ? new Date(sentAt) : new Date();

    const message = await prisma.$transaction(async (tx) => {
      const newMessage = await tx.message.create({
        data: {
          conversationId,
          senderId: req.user.id,
          recipientId,
          payload,
          status: 'SENT',
          createdAt,
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: {
          lastMessageAt: createdAt,
        },
      });

      return newMessage;
    });

    ok(
      res,
      {
        messageId: message.id,
        status: 'sent',
      },
      201
    );
  })
);

router.get(
  '/:conversationId',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const offset = Math.max(Number(req.query.offset) || 0, 0);

    await getConversationForUser(req.params.conversationId, req.user.id);

    const messages = await prisma.message.findMany({
      where: {
        conversationId: req.params.conversationId,
      },
      orderBy: {
        createdAt: 'asc',
      },
      skip: offset,
      take: limit,
    });

    ok(res, {
      messages: messages.map(serializeMessage),
    });
  })
);

router.post(
  '/:messageId/delivered',
  asyncHandler(async (req, res) => {
    const message = await prisma.message.findUnique({
      where: { id: req.params.messageId },
    });

    if (!message) {
      throw new ApiError(404, 'MESSAGE_NOT_FOUND', 'Message not found');
    }

    if (message.recipientId !== req.user.id) {
      throw new ApiError(403, 'FORBIDDEN', 'Only the recipient can mark a message delivered');
    }

    await prisma.message.update({
      where: { id: message.id },
      data: {
        status: message.status === 'READ' ? 'READ' : 'DELIVERED',
        deliveredAt: message.deliveredAt || new Date(),
      },
    });

    ok(res, { message: 'Message marked as delivered' });
  })
);

router.post(
  '/:messageId/read',
  asyncHandler(async (req, res) => {
    const message = await prisma.message.findUnique({
      where: { id: req.params.messageId },
    });

    if (!message) {
      throw new ApiError(404, 'MESSAGE_NOT_FOUND', 'Message not found');
    }

    if (message.recipientId !== req.user.id) {
      throw new ApiError(403, 'FORBIDDEN', 'Only the recipient can mark a message read');
    }

    await prisma.message.update({
      where: { id: message.id },
      data: {
        status: 'READ',
        deliveredAt: message.deliveredAt || new Date(),
        readAt: new Date(),
      },
    });

    ok(res, { message: 'Message marked as read' });
  })
);

export default router;

export const serializeUser = (user) => ({
  id: user.id,
  username: user.username,
});

export const serializeConversation = (conversation, currentUserId) => {
  const otherUser = conversation.user1Id === currentUserId ? conversation.user2 : conversation.user1;
  const lastMessage = conversation.messages?.[0];

  return {
    id: conversation.id,
    user1Id: conversation.user1Id,
    user2Id: conversation.user2Id,
    otherUser: otherUser ? serializeUser(otherUser) : null,
    lastMessageAt: conversation.lastMessageAt?.toISOString() || null,
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
    lastMessage: lastMessage
      ? {
          id: lastMessage.id,
          conversationId: lastMessage.conversationId,
          senderId: lastMessage.senderId,
          recipientId: lastMessage.recipientId,
          payload: lastMessage.payload,
          status: lastMessage.status,
          createdAt: lastMessage.createdAt.toISOString(),
        }
      : null,
  };
};

export const serializeMessage = (message) => ({
  id: message.id,
  conversationId: message.conversationId,
  senderId: message.senderId,
  recipientId: message.recipientId,
  payload: message.payload,
  status: message.status,
  createdAt: message.createdAt.toISOString(),
  deliveredAt: message.deliveredAt?.toISOString() || null,
  readAt: message.readAt?.toISOString() || null,
});

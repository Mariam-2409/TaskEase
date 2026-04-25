export const normalizeConversationPair = (userIdA, userIdB) =>
  [userIdA, userIdB].sort((left, right) => left.localeCompare(right));

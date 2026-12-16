const prisma = require('../prisma');
const { emitToUsers } = require('../realtime');
const { HttpError } = require('../middlewares/errors');

async function getConversationAsParticipant(conversationId, userId) {
  const conversation = await prisma.conversation.findUnique({
    where: { idConversation: conversationId },
    include: { record: true },
  });
  if (!conversation) throw new HttpError(404, 'Conversation introuvable');

  const isBuyer = conversation.userId === userId;
  const isSeller = conversation.record.sellerId === userId;
  if (!isBuyer && !isSeller) {
    throw new HttpError(403, 'Tu ne participes pas à cette conversation');
  }

  return conversation;
}

async function openConversation(userId, recordId) {
  const record = await prisma.record.findUnique({ where: { idRecord: recordId } });
  if (!record) throw new HttpError(404, 'Annonce introuvable');
  if (record.sellerId === userId) {
    throw new HttpError(403, 'Tu ne peux pas contacter ta propre annonce');
  }
  if (record.status === 'SOLD') throw new HttpError(409, 'Annonce déjà vendue');

  return prisma.conversation.upsert({
    where: { userId_recordId: { userId, recordId } },
    update: {},
    create: { userId, recordId },
  });
}

async function listMyConversations(userId) {
  return prisma.conversation.findMany({
    where: { OR: [{ userId }, { record: { sellerId: userId } }] },
    include: {
      record: { select: { idRecord: true, title: true, artist: true, status: true } },
      messages: { orderBy: { sentAt: 'desc' }, take: 1 },
    },
    orderBy: { createdAt: 'desc' },
  });
}

async function listMessages(conversationId, userId) {
  await getConversationAsParticipant(conversationId, userId);

  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { sentAt: 'asc' },
    include: {
      user: { select: { idUser: true, pseudo: true } },
      offer: true,
    },
  });
}

async function sendMessage(conversationId, userId, content) {
  const conversation = await getConversationAsParticipant(conversationId, userId);

  if (conversation.record.status === 'SOLD') {
    throw new HttpError(409, 'Cette annonce est vendue : plus aucune interaction possible');
  }

  const message = await prisma.message.create({
    data: { content, userId, conversationId },
    include: { user: { select: { idUser: true, pseudo: true } } },
  });

  emitToUsers([conversation.userId, conversation.record.sellerId], 'message:new', message);
  return message;
}

module.exports = {
  getConversationAsParticipant,
  openConversation,
  listMyConversations,
  listMessages,
  sendMessage,
};
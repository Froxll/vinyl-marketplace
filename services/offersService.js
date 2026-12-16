const prisma = require('../prisma');
const { HttpError } = require('../middlewares/errors');
const { getConversationAsParticipant } = require('./conversationsService');
const { emitToUsers } = require('../realtime');

async function getOfferForSeller(offerId, userId) {
  const offer = await prisma.offer.findUnique({
    where: { idOffer: offerId },
    include: { message: { include: { conversation: { include: { record: true } } } } },
  });
  if (!offer) throw new HttpError(404, 'Offre introuvable');

  const record = offer.message.conversation.record;
  if (record.sellerId !== userId) {
    throw new HttpError(403, 'Seul le vendeur peut répondre à une offre');
  }
  if (offer.status !== 'PENDING') {
    throw new HttpError(409, 'Cette offre a déjà reçu une réponse');
  }
  if (record.status === 'SOLD') throw new HttpError(409, 'Annonce déjà vendue');

  return { offer, record };
}

async function acceptOffer(offerId, userId) {
  const { offer, record } = await getOfferForSeller(offerId, userId);

  const accepted = await prisma.$transaction(async (tx) => {
    const sold = await tx.record.updateMany({
      where: { idRecord: record.idRecord, status: 'FOR_SALE' },
      data: { status: 'SOLD' },
    });
    if (sold.count === 0) throw new HttpError(409, 'Annonce déjà vendue');

    await tx.offer.updateMany({
      where: {
        idOffer: { not: offerId },
        status: 'PENDING',
        message: { conversation: { recordId: record.idRecord } },
      },
      data: { status: 'REJECTED' },
    });

    return tx.offer.update({
      where: { idOffer: offerId },
      data: { status: 'ACCEPTED' },
    });
  });

  emitToUsers([offer.message.conversation.userId], 'offer:accepted', accepted);
  return accepted;
}

async function rejectOffer(offerId, userId) {
  const { offer } = await getOfferForSeller(offerId, userId);

  const rejected = await prisma.offer.update({
    where: { idOffer: offerId },
    data: { status: 'REJECTED' },
  });

  emitToUsers([offer.message.conversation.userId], 'offer:rejected', rejected);
  return rejected;
}

async function createOffer(conversationId, userId, amount) {
  const conversation = await getConversationAsParticipant(conversationId, userId);

  if (conversation.userId !== userId) {
    throw new HttpError(403, "Seul l'acheteur peut faire une offre dans cette conversation");
  }
  if (conversation.record.status === 'SOLD') {
    throw new HttpError(409, 'Cette annonce est vendue : impossible de faire une offre');
  }

  const pending = await prisma.offer.findFirst({
    where: { status: 'PENDING', message: { conversationId } },
  });
  if (pending) {
    throw new HttpError(409, 'Une offre est déjà en attente dans cette conversation');
  }

  const message = await prisma.message.create({
    data: {
      content: `Offre de ${amount} €`,
      userId,
      conversationId,
      offer: { create: { amount } },
    },
    include: {
      offer: true,
      user: { select: { idUser: true, pseudo: true } },
    },
  });

  const sellerId = conversation.record.sellerId;
  emitToUsers([conversation.userId, sellerId], 'message:new', message);
  emitToUsers([sellerId], 'offer:new', message);
  return message;
}

module.exports = { getOfferForSeller, acceptOffer, rejectOffer, createOffer };
const prisma = require('../prisma');
const { HttpError } = require('../middlewares/errors');

async function listRecords({ artist, genre, condition, status, minPrice, maxPrice }) {
  const where = {};

  if (artist) where.artist = { contains: artist, mode: 'insensitive' };
  if (genre) where.genre = { equals: genre, mode: 'insensitive' };
  if (condition) where.condition = { equals: condition, mode: 'insensitive' };
  if (status) where.status = status;

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price.gte = minPrice;
    if (maxPrice !== undefined) where.price.lte = maxPrice;
  }

  return prisma.record.findMany({ where, orderBy: { idRecord: 'desc' } });
}

async function getRecord(id) {
  const record = await prisma.record.findUnique({ where: { idRecord: id } });
  if (!record) throw new HttpError(404, 'Annonce introuvable');
  return record;
}

async function getOwnedRecord(id, userId) {
  const record = await prisma.record.findUnique({ where: { idRecord: id } });
  if (!record) throw new HttpError(404, 'Annonce introuvable');
  if (record.sellerId !== userId) {
    throw new HttpError(403, "Tu n'es pas le vendeur de cette annonce");
  }
  return record;
}

async function createRecord(data) {
  const seller = await prisma.user.findUnique({ where: { idUser: data.sellerId } });
  if (!seller) throw new HttpError(404, 'Vendeur introuvable');
  return prisma.record.create({ data });
}

async function updateRecord(id, userId, data) {
  const record = await getOwnedRecord(id, userId);
  if (record.status === 'SOLD') {
    throw new HttpError(409, 'Annonce déjà vendue, modification impossible');
  }

  return prisma.record.update({ where: { idRecord: id }, data });
}

async function deleteRecord(id, userId) {
  await getOwnedRecord(id, userId);

  const nbConversations = await prisma.conversation.count({ where: { recordId: id } });
  if (nbConversations > 0) {
    throw new HttpError(409, 'Annonce liée à des conversations, suppression impossible');
  }

  await prisma.record.delete({ where: { idRecord: id } });
}

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
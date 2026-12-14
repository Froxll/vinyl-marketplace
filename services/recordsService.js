const prisma = require('../prisma');
const { HttpError } = require('../middlewares/errors');

async function listRecords() {
  return prisma.record.findMany({ orderBy: { idRecord: 'desc' } });
}

async function getRecord(id) {
  const record = await prisma.record.findUnique({ where: { idRecord: id } });
  if (!record) throw new HttpError(404, 'Annonce introuvable');
  return record;
}

async function createRecord(data) {
  const seller = await prisma.user.findUnique({ where: { idUser: data.sellerId } });
  if (!seller) throw new HttpError(404, 'Vendeur introuvable');
  return prisma.record.create({ data });
}

module.exports = { listRecords, getRecord, createRecord };
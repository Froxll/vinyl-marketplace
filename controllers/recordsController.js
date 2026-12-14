const recordsService = require('../services/recordsService');
const { HttpError } = require('../middlewares/errors');

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identifiant invalide');
  return id;
}

async function list(req, res) {
  res.json(await recordsService.listRecords());
}

async function getOne(req, res) {
  res.json(await recordsService.getRecord(parseId(req.params.id)));
}

async function create(req, res) {
  const { title, artist, genre, year, condition, price, sellerId } = req.body ?? {};

  if (!title || !artist || !genre || !condition) {
    throw new HttpError(400, 'title, artist, genre et condition sont obligatoires');
  }
  if (typeof price !== 'number' || price <= 0) {
    throw new HttpError(400, 'price doit être un nombre positif');
  }
  if (year !== undefined && !Number.isInteger(year)) {
    throw new HttpError(400, 'year doit être un entier');
  }

  const record = await recordsService.createRecord({
    title, artist, genre, year, condition, price,
    sellerId: parseId(sellerId),
  });
  res.status(201).json(record);
}

module.exports = { list, getOne, create };
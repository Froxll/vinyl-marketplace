const recordsService = require('../services/recordsService');
const { HttpError } = require('../middlewares/errors');

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identifiant invalide');
  return id;
}

function parseText(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${name} invalide`);
  }
  return value.trim();
}

function parsePrice(value, name) {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (Number.isNaN(n) || n < 0) {
    throw new HttpError(400, `${name} doit être un nombre positif`);
  }
  return n;
}

async function list(req, res) {
  const filters = {
    artist: parseText(req.query.artist, 'artist'),
    genre: parseText(req.query.genre, 'genre'),
    condition: parseText(req.query.condition, 'condition'),
    status: parseText(req.query.status, 'status'),
    minPrice: parsePrice(req.query.minPrice, 'minPrice'),
    maxPrice: parsePrice(req.query.maxPrice, 'maxPrice'),
  };

  if (filters.status && !['FOR_SALE', 'SOLD'].includes(filters.status)) {
    throw new HttpError(400, 'status doit valoir FOR_SALE ou SOLD');
  }
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined
      && filters.minPrice > filters.maxPrice) {
    throw new HttpError(400, 'minPrice ne peut pas dépasser maxPrice');
  }

  res.json(await recordsService.listRecords(filters));
}

async function getOne(req, res) {
  res.json(await recordsService.getRecord(parseId(req.params.id)));
}

function validateRecordFields(body, { partial }) {
  const data = {};

  for (const key of ['title', 'artist', 'genre', 'condition']) {
    const value = body[key];
    if (value === undefined) {
      if (!partial) throw new HttpError(400, `${key} est obligatoire`);
      continue;
    }
    if (typeof value !== 'string' || value.trim() === '') {
      throw new HttpError(400, `${key} invalide`);
    }
    data[key] = value.trim();
  }

  const { price, year } = body;

  if (price === undefined) {
    if (!partial) throw new HttpError(400, 'price est obligatoire');
  } else {
    if (typeof price !== 'number' || price <= 0) {
      throw new HttpError(400, 'price doit être un nombre positif');
    }
    data.price = price;
  }

  if (year !== undefined) {
    if (!Number.isInteger(year)) throw new HttpError(400, 'year doit être un entier');
    data.year = year;
  }

  return data;
}

async function create(req, res) {
  const data = validateRecordFields(req.body ?? {}, { partial: false });
  const record = await recordsService.createRecord({ ...data, sellerId: req.user.id });
  res.status(201).json(record);
}

async function update(req, res) {
  const id = parseId(req.params.id);
  const data = validateRecordFields(req.body ?? {}, { partial: true });

  if (Object.keys(data).length === 0) {
    throw new HttpError(400, 'Aucun champ à modifier');
  }

  res.json(await recordsService.updateRecord(id, req.user.id, data));
}

async function remove(req, res) {
  await recordsService.deleteRecord(parseId(req.params.id), req.user.id);
  res.status(204).send();
}

module.exports = { list, getOne, create, update, remove };
const conversationsService = require('../services/conversationsService');
const offersService = require('../services/offersService');
const { HttpError } = require('../middlewares/errors');
const { parseId } = require('../utils/parseId');

async function open(req, res) {
  const recordId = parseId(req.body?.recordId);
  res.json(await conversationsService.openConversation(req.user.id, recordId));
}

async function listMine(req, res) {
  res.json(await conversationsService.listMyConversations(req.user.id));
}

async function listMessages(req, res) {
  const conversationId = parseId(req.params.id);
  res.json(await conversationsService.listMessages(conversationId, req.user.id));
}

async function sendMessage(req, res) {
  const conversationId = parseId(req.params.id);

  const content = req.body?.content;
  if (typeof content !== 'string' || content.trim().length === 0 || content.trim().length > 1000) {
    throw new HttpError(400, 'content doit être une chaîne de 1 à 1000 caractères');
  }

  const message = await conversationsService.sendMessage(
    conversationId,
    req.user.id,
    content.trim()
  );
  res.status(201).json(message);
}

async function createOffer(req, res) {
  const conversationId = parseId(req.params.id);

  const { amount } = req.body ?? {};
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    throw new HttpError(400, 'amount doit être un nombre strictement positif');
  }
  if (amount > 1000000 || Math.round(amount * 100) / 100 !== amount) {
    throw new HttpError(400, 'amount : 1 000 000 maximum et 2 décimales maximum');
  }

  const message = await offersService.createOffer(conversationId, req.user.id, amount);
  res.status(201).json(message);
}

module.exports = { open, listMine, listMessages, sendMessage, createOffer };
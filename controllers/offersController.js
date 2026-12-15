const offersService = require('../services/offersService');
const { parseId } = require('../utils/parseId');

async function accept(req, res) {
  res.json(await offersService.acceptOffer(parseId(req.params.id), req.user.id));
}

async function reject(req, res) {
  res.json(await offersService.rejectOffer(parseId(req.params.id), req.user.id));
}

module.exports = { accept, reject };
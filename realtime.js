const { WebSocketServer } = require('ws');
const jwt = require('jsonwebtoken');

const clients = new Map(); // userId -> Set de connexions

function addClient(userId, ws) {
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(ws);
}

function removeClient(userId, ws) {
  const set = clients.get(userId);
  if (!set) return;
  set.delete(ws);
  if (set.size === 0) clients.delete(userId);
}

function emitToUsers(userIds, type, data) {
  const payload = JSON.stringify({ type, data });
  for (const userId of new Set(userIds)) {
    for (const ws of clients.get(userId) ?? []) {
      if (ws.readyState === ws.OPEN) ws.send(payload);
    }
  }
}

function userIdFromRequest(req) {
  const token = new URL(req.url, 'http://localhost').searchParams.get('token');
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const id = Number(payload.sub);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

function attachWebSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const userId = userIdFromRequest(req);
    if (!userId) {
      ws.close(1008, 'Token manquant ou invalide');
      return;
    }

    addClient(userId, ws);
    ws.send(JSON.stringify({ type: 'connected', data: { userId } }));

    ws.on('close', () => removeClient(userId, ws));
    ws.on('error', () => removeClient(userId, ws));
  });
}

module.exports = { attachWebSocket, emitToUsers };
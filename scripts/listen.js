const WebSocket = require('ws');

const ws = new WebSocket(`ws://localhost:3000/ws?token=${process.argv[2]}`);

ws.on('open', () => console.log('connecté'));
ws.on('message', (data) => console.log(data.toString()));
ws.on('close', (code, reason) => console.log('fermé', code, reason.toString()));
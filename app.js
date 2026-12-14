const express = require('express');
const prisma = require('./prisma');
const recordsRouter = require('./routes/records');
const { errorHandler } = require('./middlewares/errors');

const app = express();
app.use(express.json());
app.use('/records', recordsRouter);
app.use(errorHandler);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;

async function start() {
  await prisma.$connect();
  console.log('PostgreSQL connecté');
  app.listen(PORT, (err) => {
  if (err) {
    console.error(`Impossible d'écouter sur le port ${PORT} :`, err.message);
    process.exit(1);
  }
  console.log(`API sur http://localhost:${PORT}`);
});
}

start().catch((err) => {
  console.error('Démarrage impossible :', err.message);
  process.exit(1);
});
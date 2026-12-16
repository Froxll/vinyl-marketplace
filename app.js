const express = require('express');
const prisma = require('./prisma');
const recordsRouter = require('./routes/records');
const authRouter = require('./routes/auth');
const conversationsRouter = require('./routes/conversations');
const offersRouter = require('./routes/offers');
const { errorHandler } = require('./middlewares/errors');
const { attachWebSocket } = require('./realtime');

const app = express();
app.use(express.json());
app.use('/records', recordsRouter);
app.use('/auth', authRouter);
app.use('/conversations', conversationsRouter);
app.use('/offers', offersRouter);

app.get('/', (req, res) => {
  res.redirect('/records');
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error('Erreur : JWT_SECRET est manquant dans les variables d\'environnement (.env)');
    process.exit(1);
  }

  await prisma.$connect();
  console.log('PostgreSQL connecté');

  const server = app.listen(PORT, (err) => {
    if (err) {
      console.error(`Impossible d'écouter sur le port ${PORT} :`, err.message);
      process.exit(1);
    }
    console.log(`API sur http://localhost:${PORT}`);
  });
  attachWebSocket(server);
}

start().catch((err) => {
  console.error('Démarrage impossible :', err.message);
  process.exit(1);
});
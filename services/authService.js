const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prisma');
const { HttpError } = require('../middlewares/errors');

const SALT_ROUNDS = 10;

function publicUser(user) {
  const { passwordHash, ...rest } = user;
  return rest;
}

async function register({ pseudo, email, password }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const user = await prisma.user.create({ data: { pseudo, email, passwordHash } });
    return publicUser(user);
  } catch (err) {
    if (err.code === 'P2002') throw new HttpError(409, 'Pseudo ou email déjà utilisé');
    throw err;
  }
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new HttpError(401, 'Email ou mot de passe incorrect');

  const token = jwt.sign({ sub: String(user.idUser) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
  return { token, user: publicUser(user) };
}

module.exports = { register, login };
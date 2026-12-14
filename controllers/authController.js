const authService = require('../services/authService');
const { HttpError } = require('../middlewares/errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function register(req, res) {
  const { pseudo, email, password } = req.body ?? {};
  if (typeof pseudo !== 'string' || pseudo.trim().length < 3) {
    throw new HttpError(400, 'pseudo : 3 caractères minimum');
  }
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    throw new HttpError(400, 'email invalide');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new HttpError(400, 'password : 8 caractères minimum');
  }

  const user = await authService.register({
    pseudo: pseudo.trim(),
    email: email.trim().toLowerCase(),
    password,
  });
  res.status(201).json(user);
}

async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'email et password sont obligatoires');
  }
  res.json(await authService.login({ email: email.trim().toLowerCase(), password }));
}

module.exports = { register, login };
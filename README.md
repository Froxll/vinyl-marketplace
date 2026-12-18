# Vinyl Marketplace : API

Backend d'une place de marché de vinyles : une API REST et un WebSocket pour acheter, vendre et négocier des disques.

Projet du module **Web Development NodeJS** (ISEN Nantes, M2). Il n'y a pas d'interface : le front sera réalisé en Angular dans un cours ultérieur.

## Fonctionnalités

- **Comptes** : inscription, connexion, mot de passe hashé (bcrypt), routes protégées par un token JWT.
- **Annonces** : liste et détail publics, filtres cumulables (artiste, genre, état, statut, fourchette de prix).
- **Mes annonces** : créer, modifier et supprimer ses propres annonces, et seulement les siennes.
- **Conversations** : un acheteur et un vendeur échangent des messages au sujet d'une annonce.
- **Offres** : l'acheteur propose un prix dans la conversation, le vendeur accepte ou refuse. Accepter une offre marque l'annonce comme vendue et refuse les autres offres en attente, en une seule transaction. Une annonce vendue reste consultable, mais n'accepte plus aucune interaction.
- **Temps réel** : un WebSocket prévient les participants en direct (nouveau message, nouvelle offre, réponse du vendeur).
- **Données** : tout est enregistré dans PostgreSQL, via Prisma.

## Stack

Node.js, Express 5, PostgreSQL, Prisma 6.19, jsonwebtoken, bcryptjs, ws.

## Prérequis

- **Node.js 20.6 ou plus**
- **PostgreSQL**

## Installation

### 1. Cloner le projet

```bash
git clone https://github.com/Froxll/vinyl-marketplace.git
cd vinyl-marketplace
npm install
```

### 2. Configurer l'environnement

```bash
cp .env.example .env
```

Puis renseigne les variables du fichier `.env` :

| Variable | Rôle | Exemple |
|---|---|---|
| `DATABASE_URL` | connexion PostgreSQL | `postgresql://postgres:motdepasse@localhost:5432/vinyl_marketplace?schema=public` |
| `JWT_SECRET` | clé de signature des tokens (**obligatoire**, le serveur refuse de démarrer sans elle) | voir ci-dessous |
| `JWT_EXPIRES_IN` | durée de validité d'un token | `1d` |
| `PORT` | port du serveur (optionnel) | `3000` |

Pour générer un secret :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Créer la base et les tables

```bash
psql -U postgres -c "CREATE DATABASE vinyl_marketplace;"
npx prisma migrate deploy
npx prisma generate
```

### 4. Lancer le serveur

```bash
npm run dev      # développement
npm start        # production
```

La console doit afficher `PostgreSQL connecté` puis `API sur http://localhost:3000`. Vérification :

```bash
curl localhost:3000/health
# {"status":"ok"}
```

### 5. Données d'exemple (optionnel)

Le script de seed ajoute sept annonces au premier utilisateur de la base. Crée donc d'abord un compte (voir l'exemple d'utilisation plus bas), puis :

```bash
npm run seed
```

## Structure du projet

```
vinyl-marketplace/
├── app.js
├── realtime.js
├── prisma.js
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.js
├── routes/
├── controllers/
├── services/
├── middlewares/
├── utils/
├── scripts/listen.js
├── docs/mcd.svg
├── .env.example
└── README.md
```

Chaque requête suit le même chemin : **route → controller → service → Prisma**. Les erreurs sont lancées sous forme d'`HttpError` et traitées par un gestionnaire central (`middlewares/errors.js`).

## API

Les routes protégées demandent l'en-tête `Authorization: Bearer <token>`, où le token est celui renvoyé par la connexion.

| Méthode | Route | Accès | Rôle |
|---|---|---|---|
| POST | `/auth/register` | public | inscription (`pseudo`, `email`, `password` de 8 caractères minimum) |
| POST | `/auth/login` | public | connexion, renvoie `{ token, user }` |
| GET | `/records` | public | liste des annonces, avec filtres (voir plus bas) |
| GET | `/records/:id` | public | détail d'une annonce |
| POST | `/records` | connecté | créer une annonce (`title`, `artist`, `genre`, `condition`, `price`, `year` optionnel) |
| PATCH | `/records/:id` | vendeur | modifier son annonce (champs : `title`, `artist`, `genre`, `year`, `condition`, `price`) |
| DELETE | `/records/:id` | vendeur | supprimer son annonce |
| POST | `/conversations` | connecté | ouvrir (ou retrouver) la conversation sur une annonce (`recordId`) |
| GET | `/conversations` | connecté | mes conversations, comme acheteur ou comme vendeur |
| GET | `/conversations/:id/messages` | participant | historique des messages |
| POST | `/conversations/:id/messages` | participant | envoyer un message (`content`, 1 à 1000 caractères) |
| POST | `/conversations/:id/offers` | acheteur | faire une offre (`amount`) |
| POST | `/offers/:id/accept` | vendeur | accepter une offre |
| POST | `/offers/:id/reject` | vendeur | refuser une offre |
| GET | `/health` | public | état du serveur |

### Filtres de `GET /records`

Tous les paramètres sont optionnels et cumulables :

| Paramètre | Effet |
|---|---|
| `artist` | contient le texte, sans tenir compte de la casse |
| `genre` | égal au texte, sans tenir compte de la casse |
| `condition` | égal au texte, sans tenir compte de la casse |
| `status` | `FOR_SALE` ou `SOLD` |
| `minPrice`, `maxPrice` | fourchette de prix |

Exemple : `GET /records?genre=rap&maxPrice=30&status=FOR_SALE`

### Codes de réponse

| Code | Signification |
|---|---|
| 200 | succès |
| 201 | ressource créée |
| 204 | succès sans contenu |
| 400 | requête invalide |
| 401 | non connecté, token absent, invalide ou expiré |
| 403 | connecté mais non autorisé |
| 404 | ressource introuvable |
| 409 | conflit d'état |
| 500 | erreur interne |

Les erreurs sont toujours renvoyées sous la forme `{ "error": "message" }`. Les prix (`price`, `amount`) sont renvoyés sous forme de chaînes.

## Règles métier

- Seul le vendeur d'une annonce peut la modifier ou la supprimer. Une annonce déjà vendue ne peut plus être modifiée, et une annonce liée à des conversations ne peut pas être supprimée.
- On ne peut pas contacter sa propre annonce, ni ouvrir une conversation sur une annonce vendue.
- Il n'existe qu'une conversation par couple (acheteur, annonce).
- Seuls l'acheteur et le vendeur voient une conversation et peuvent y écrire.
- Seul l'acheteur fait une offre, et une seule offre peut être en attente par conversation.
- Seul le vendeur accepte ou refuse une offre en attente.
- Accepter une offre, en une seule transaction : l'annonce passe à `SOLD`, l'offre à `ACCEPTED`, et toutes les autres offres en attente sur cette annonce passent à `REJECTED`. La vente ne peut pas avoir lieu deux fois, même si deux requêtes arrivent en même temps.
- Une annonce vendue reste consultable, mais ne permet plus aucune interaction.

## WebSocket

Connexion : `ws://localhost:3000/ws?token=<JWT>`

Le token est vérifié dès la connexion. S'il est absent ou invalide, le serveur ferme la connexion avec le code `1008`. Un même utilisateur peut avoir plusieurs connexions (plusieurs onglets, par exemple).

Chaque événement est un message JSON `{ "type": "...", "data": { ... } }` :

| Événement | Destinataires | Contenu de `data` |
|---|---|---|
| `connected` | le client qui se connecte | `{ userId }` |
| `message:new` | l'acheteur et le vendeur | le message (avec l'expéditeur et son éventuelle offre) |
| `offer:new` | le vendeur | le message qui porte la nouvelle offre |
| `offer:accepted` | l'acheteur concerné | l'offre acceptée |
| `offer:rejected` | l'acheteur concerné | l'offre refusée |

Les événements sont envoyés après l'écriture en base, jamais avant.

Pour écouter en console :

```bash
node scripts/listen.js <token>
```

## Exemple d'utilisation

```bash
# inscription
curl -X POST localhost:3000/auth/register -H "Content-Type: application/json" \
  -d '{"pseudo":"alice","email":"alice@example.com","password":"motdepasse123"}'

# connexion : renvoie { "token": "...", "user": { ... } }
curl -X POST localhost:3000/auth/login -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"motdepasse123"}'

# créer une annonce
curl -X POST localhost:3000/records \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"title":"Kind of Blue","artist":"Miles Davis","genre":"Jazz","year":1959,"condition":"VG+","price":45}'

# parcourir les annonces
curl "localhost:3000/records?genre=jazz&maxPrice=50"
```

## Base de données

Le diagramme entité-association (MCD) est dans [`docs/MCD/MCD.svg`](docs/MCD/MCD.svg).

![MCD](docs/MCD/MCD.svg)

Cinq tables : `users`, `records`, `conversations`, `messages`, `offers`. Une offre est portée par un message (relation un-à-un), ce qui la fait apparaître dans le fil de la conversation. 
Contraintes principales : pseudo et email uniques, une seule conversation par couple (acheteur, annonce), statuts de l'annonce (`FOR_SALE`, `SOLD`) et de l'offre (`PENDING`, `ACCEPTED`, `REJECTED`) définis par des enums.

Le schéma complet se trouve dans `prisma/schema.prisma`.

## Extras réalisés

- **Socket auth** : le token JWT est vérifié à la connexion du WebSocket.
- **Migrations** : le schéma évolue par migrations Prisma versionnées dans `prisma/migrations/`.
- **WebSocket** : déjà présenté.

## Qui a fait quoi

Projet réalisé seul
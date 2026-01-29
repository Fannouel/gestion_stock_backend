# SMART BUSINESS API

API RESTful moderne construite avec **Node.js**, **Express**, **TypeScript** et **Prisma** pour gérer une application de gestion d'entreprise intelligente (ventes, stock, RH, finance, abonnements, formations, etc.).

**Environnement actuel** : Développement / Production-ready

## Caractéristiques principales

- Authentification JWT sécurisée
- Gestion multi-entreprises
- Système d'abonnements et offres
- Gestion complète des stocks (produits, approvisionnements, alertes)
- Commandes & factures (paiement cash / crédit)
- Notifications internes
- Upload de fichiers vers MinIO / S3-compatible
- Documentation OpenAPI / Swagger intégrée
- Validation automatique des requêtes (express-openapi-validator)

## Technologies utilisées

| Catégorie           | Technologie                          | Version   |
|---------------------|--------------------------------------|-----------|
| Langage             | TypeScript                           | 5.9+      |
| Framework           | Express                              | 5.x       |
| ORM / Base de données | Prisma + PostgreSQL                | 6.x       |
| Authentification    | JWT + bcrypt                         | —         |
| Stockage fichiers   | MinIO / AWS S3 (multer-s3)           | —         |
| Documentation API   | Swagger UI + swagger-jsdoc           | —         |
| Validation          | express-openapi-validator            | 5.x       |
| Envoi email         | Nodemailer                           | 7.x       |
| Tâches planifiées   | node-cron                            | 4.x       |
| Tests               | Jest + ts-jest                       | 30.x      |

## Prérequis

- Node.js ≥ 20
- npm
- PostgreSQL ≥ 15 (ou Docker)
- MinIO ou S3-compatible (optionnel pour upload)
- Redis (optionnel pour cache ou file d’attente)

## Installation rapide

```bash
# 1. Cloner le projet
git clone https://github.com/smartbusiness6/gestion_stock_backend.git
cd smart-backend

# 2. Installer les dépendances
npm install

# 3. Copier et configurer l'environnement
cp .env.example .env
# → Modifier .env avec tes valeurs (DATABASE_URL, JWT_SECRET, MINIO_*, etc.)

# 4. Générer le client Prisma + migrations
npx prisma generate
npx prisma migrate dev --name init

# 5. Lancer le serveur
npm run start
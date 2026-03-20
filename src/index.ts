// index.ts
import cors from 'cors';
import dotenv from "dotenv";
import type { Express } from 'express';
import express from 'express';
import http from 'http';
import { setupSocketHandlers } from './config/socket.handlers.ts';
import { socketManager } from './config/socket.manager.ts';
import AdminRouter from './router/admin.route.ts';
import authRouter from './router/auth.route.ts';
import cnapsRouter from './router/cnaps.route.ts';
import contactsRouter from './router/contacts.route.ts';
import financeRouter from './router/finance.route.ts';
import formationRouter from './router/formation.route.ts';
import NotificationRouter from './router/notification.route.ts';
import payRouter from './router/pay.route.ts';
import reportRouter from './router/report.route.ts';
import rhRouter from './router/rh.route.ts';
import stockRouter from './router/stock.route.ts';
import venteRouter from './router/vente.route.ts';
import { swaggerUiServe, swaggerUiSetup } from './swagger.ts';
import { deleteExpiredBlacklistedToken, markLateFacture, startArchiveCleanupCron } from './utils/tasks/ExpirationViewer.ts';
import { checkExpiredProducts } from './utils/tasks/StockMonitoring.ts';
import crypto from 'crypto';

dotenv.config();

const app: Express = express();

// ✅ Middlewares Express EN PREMIER, avant tout le reste
app.use(express.json());
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Routes
app.use('/auth', authRouter);
app.use('/admin', AdminRouter);
app.use('/cnaps', cnapsRouter);
app.use('/notifications', NotificationRouter);
app.use('/pay', payRouter);
app.use('/stock', stockRouter);
app.use('/vente', venteRouter);
app.use('/finance', financeRouter);
app.use("/rh", rhRouter);
app.use('/contacts', contactsRouter);
app.use('/formation', formationRouter);
app.use('/report', reportRouter);
app.use("/api", swaggerUiServe, swaggerUiSetup);

// ✅ Serveur HTTP créé après les middlewares Express
const server = http.createServer(app);

// ✅ socket.config.ts est maintenant la source unique de vérité pour la config
const socketConfig = {
  cors: {
    origin: process.env.FRONTEND_URL || "*", // ✅ Utiliser une variable d'env en prod
    methods: ["GET", "POST"],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling'] as const
};

// Initialiser Socket.IO
const io = socketManager.initialize(server, socketConfig);
setupSocketHandlers(io);

// Tâches cron
startArchiveCleanupCron();
deleteExpiredBlacklistedToken();
markLateFacture();
checkExpiredProducts();

server.listen(3000, () => {
  console.log('🚀 Serveur Express et Socket.IO démarré sur le port 3000');
});

// Arrêt propre
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  socketManager.close();
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('SIGINT received, closing server...');
  socketManager.close();
  server.close(() => process.exit(0));
});

console.log(crypto.randomBytes(7).toString("hex").toUpperCase().substring(0,7))

export { server };
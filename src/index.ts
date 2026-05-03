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
import { checkExpiredProducts, checkLowStockProducts } from './utils/tasks/StockMonitoring.ts';
import crypto from 'crypto';
import path from 'path';
import adminAccountRouter from './router/admin/adminAccount.route.ts';
import { initializeAllCronJobs } from './utils/tasks/cronTasks.ts';
import { prisma } from './lib/prisma.ts';

dotenv.config({ path: new URL('../.env', import.meta.url).pathname, override: true });

// ── Origine frontend (une seule source de vérité) ──────────────────────────
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const PORT = Number(process.env.PORT) || 3000;

const app: Express = express();
const corsOptions = {
  origin: [
    FRONTEND_URL,
    'http://localhost:5174',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://localhost:8081',
    'http://127.0.0.1:8081',
    'https://societesmartbusiness.com',
    'https://www.societesmartbusiness.com'
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
  credentials: true,
  optionsSuccessStatus: 200
};
// ── Middlewares Express ────────────────────────────────────────────────────
app.use(express.json());
app.use(cors(
  // {
  //   origin: FRONTEND_URL,       // ← plus de '*'
  //   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  //   allowedHeaders: ['Content-Type', 'Authorization'],
  //   credentials: true,          // ← compatible maintenant que origin est explicite
  // }
  corsOptions
));

// ── Routes ─────────────────────────────────────────────────────────────────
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
app.use('/client', adminAccountRouter)
app.use("/api", swaggerUiServe, swaggerUiSetup);

// ── Fichiers statiques ─────────────────────────────────────────────────────
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// ── Serveur HTTP ───────────────────────────────────────────────────────────
const server = http.createServer(app);

// ── Config Socket.IO ───────────────────────────────────────────────────────
const socketConfig = {
  cors: {
    origin: corsOptions.origin,     // ← même liste d'origines
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling'] as const,
};

// ── Initialisation Socket.IO ───────────────────────────────────────────────
const io = socketManager.initialize(server, socketConfig);
setupSocketHandlers(io);

// // ── Tâches cron ───────────────────────────────────────────────────────────
// startArchiveCleanupCron();
// deleteExpiredBlacklistedToken();
// markLateFacture();
// checkExpiredProducts();
// checkLowStockProducts();

// ── Démarrage ─────────────────────────────────────────────────────────────
const startServer = async (): Promise<void> => {
  try {
    await prisma.$connect();
    console.log('✅ DB connected');
  } catch (error) {
    console.error('❌ DB connection failed', error);
    process.exit(1);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Serveur Express et Socket.IO démarré sur le port ${PORT}`);
    console.log(`🌐 CORS autorisé pour : ${FRONTEND_URL}`);

    //Demarrage et centralisation des taches cron
    setTimeout(() => {
      initializeAllCronJobs();
    }, 5000);
  });
};

startServer();

// ── Arrêt propre ───────────────────────────────────────────────────────────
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

console.log(crypto.randomBytes(7).toString("hex").toUpperCase().substring(0, 7));

export { server };

import type { Express, Request, Response } from 'express'
import express from 'express'
import cors from 'cors'
import { swaggerUiServe, swaggerUiSetup } from './swagger.ts'
import stockRouter from './router/stock.route.ts'
import venteRouter from './router/vente.route.ts'
import financeRouter from './router/finance.route.ts'
import rhRouter from './router/rh.route.ts'
import authRouter from './router/auth.route.ts'
import dotenv from "dotenv"
import AdminRouter from './router/admin.route.ts'
import { deleteExpiredBlacklistedToken, markLateFacture, startArchiveCleanupCron } from './utils/tasks/ExpirationViewer.ts'
import contactsRouter from './router/contacts.route.ts'
import cnapsRouter from './router/cnaps.route.ts'
import formationRouter from './router/formation.route.ts'
import payRouter from './router/pay.route.ts'
import NotificationRouter from './router/notification.route.ts'
import reportRouter from './router/report.route.ts'


dotenv.config()

const app:Express = express()
app.use(express.json())
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))

app.use('/auth',authRouter)
app.use('/admin',AdminRouter)
app.use('/cnaps',cnapsRouter)
app.use('/notifications',NotificationRouter)
app.use('/pay',payRouter)
app.use('/stock',stockRouter)
app.use('/vente',venteRouter)
app.use('/finance',financeRouter)
app.use("/rh",rhRouter)
app.use('/contacts',contactsRouter)
app.use('/formation', formationRouter)
app.use('/report',reportRouter)
app.use("/api",swaggerUiServe, swaggerUiSetup)

//Tache cron pour supprimer les archives expirés
startArchiveCleanupCron()

//Tache cron pour enlever les token blacklistés expirés
deleteExpiredBlacklistedToken()

//marquer les factures en retard
markLateFacture()

app.listen(3000)
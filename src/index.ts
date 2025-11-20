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
import path from 'path'
import AdminRouter from './router/admin.route.ts'
import { deleteExpiredBlacklistedToken, markLateFacture, startArchiveCleanupCron } from './utils/tasks/ExpirationViewer.ts'
import contactsRouter from './router/contacts.route.ts'


// export const env = dotenv.config({path:path.resolve('.env')})

const app:Express = express()
app.use(express.json())
app.use(cors())

app.use('/auth',authRouter)
app.use('/admin',AdminRouter)
app.use('/stock',stockRouter)
app.use('/vente',venteRouter)
app.use('/finance',financeRouter)
app.use("/rh",rhRouter)
app.use('/contacts',contactsRouter)
app.use("/api",swaggerUiServe, swaggerUiSetup)

//Tache cron pour supprimer les archives expirés
startArchiveCleanupCron()

//Tache cron pour enlever les token blacklistés expirés
deleteExpiredBlacklistedToken()

//marquer les factures en retard
markLateFacture()

app.listen(3000)
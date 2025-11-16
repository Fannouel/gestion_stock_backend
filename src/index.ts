import type { Express, Request, Response } from 'express'
import express from 'express'
import cors from 'cors'
import { swaggerUiServe, swaggerUiSetup } from './swagger.ts'
import stockRouter from './router/stock.route.ts'
import venteRouter from './router/vente.route.ts'
import financeRouter from './router/finance.route.ts'
import rhRouter from './router/rh.route.ts'


const app:Express = express()
app.use(express.json())
app.use(cors())

app.use('/stock',stockRouter)
app.use('/vente',venteRouter)
app.use('/finance',financeRouter)
app.use("/rh",rhRouter)
app.use("/api",swaggerUiServe, swaggerUiSetup)

app.listen(3000)
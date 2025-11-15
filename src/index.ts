import type { Express, Request, Response } from 'express'
import express from 'express'
import { swaggerUiServe, swaggerUiSetup } from './swagger.ts'
import stockRouter from './router/stock.route.ts'
import venteRouter from './router/vente.route.ts'
import financeRouter from './router/finance.route.ts'
import rhRouter from './router/rh.route.ts'


const app:Express = express()
app.use(express.json())

app.get('/',(req:Request,res:Response)=>{
    console.log('init console '+req.body)
    res.send({"greeting":"Hellow"})
})

app.use('/stock',stockRouter)
app.use('/vente',venteRouter)
app.use('/finance',financeRouter)
app.use("/rh",rhRouter)
app.get("/api",swaggerUiServe)

app.listen(3000)
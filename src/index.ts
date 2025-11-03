import type { Express, Request, Response } from 'express'
import express from 'express'
import { getAllUsers } from './controller/UserController.ts'


const app:Express = express()
app.use(express.json())

app.get('/',(req:Request,res:Response)=>{
    console.log('init console '+req.body)
    res.send({"greeting":"Hellow"})
})

app.get('/users',(req:Request,res:Response)=>{
    res.send(getAllUsers())
})

app.listen(3000)
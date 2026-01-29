import express, { type Request, type Response } from "express"
import staffRouter from "./RH/staff.route.ts"
import professionRouter from "./RH/profession.route.ts"
import pointageRouter from "./RH/pointage.route.ts"
import congeRouter from "./RH/conge.route.ts"


const rhRouter = express.Router()

rhRouter.use('/staff',staffRouter)
rhRouter.use('/pointage',pointageRouter)
rhRouter.use('/profession',professionRouter)
rhRouter.use('/conge',congeRouter)

export default rhRouter
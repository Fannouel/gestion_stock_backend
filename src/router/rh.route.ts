import express, { type Request, type Response } from "express"
import staffRouter from "./RH/staff.route.ts"
import salarierRouter from "./RH/salaries.route.ts"
import professionRouter from "./RH/profession.route.ts"
import pointageRouter from "./RH/pointage.route.ts"


const rhRouter = express.Router()

rhRouter.use('/staff',staffRouter)
rhRouter.use('/pointage',pointageRouter)
rhRouter.use('/salaries',salarierRouter)
rhRouter.use('/profession',professionRouter)

export default rhRouter
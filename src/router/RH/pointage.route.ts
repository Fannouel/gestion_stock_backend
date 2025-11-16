import { Router, type Request, type Response } from "express";
import PointageController from "../../controller/RH/PointageController.ts";

const pointageRouter = Router()

pointageRouter.get('/in/:id',async (req:Request,res:Response)=>{
    const pointage = await PointageController.enter(req.body)
    res.status(200).send(pointage)
})

pointageRouter.get('/out/:id',async (req:Request,res:Response)=>{
    const {id} = req.params
    const pointage = await PointageController.out(parseInt(id!))
    res.status(200).send(pointage)
})

pointageRouter.get('/registers/:id',async (req:Request,res:Response)=>{
    const {id} = req.params
    const pointages = await PointageController.pointRegister(parseInt(id!))
    res.status(200).send(pointages)
})

export default pointageRouter
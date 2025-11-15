import { Router, type Request, type Response } from "express";
import FinanceController from "../controller/finance/FinanceController.ts";

const financeRouter:Router = Router()

financeRouter.get('/bilan',async (req:Request,res:Response)=>{
    const bilan = await FinanceController.bilan()
    res.status(200).json(bilan)
})

financeRouter.get('/revenue/week',async (req:Request,res:Response)=>{
    const wr = await FinanceController.weeklyRevenue()
    res.status(200).json(wr)
})

export default financeRouter
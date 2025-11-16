import { Router, type Request, type Response } from "express";
import FinanceController from "../controller/finance/FinanceController.ts";

const financeRouter:Router = Router()

/**
 * @swagger
 * /finance/bilan:
 *   get:
 *     summary: Bilan financière
 *     tags: [Finance - Bilan]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bilan financière
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                  revenus:
 *                      type: integer
 *                  depense:
 *                       type: integer
 *                  variation:
 *                        type: string
 */
financeRouter.get('/bilan',async (req:Request,res:Response)=>{
    const bilan = await FinanceController.bilan()
    res.status(200).json(bilan)
})


/**
 * @swagger
 * /finance/revenue/week:
 *   get:
 *     summary: Revenus hebdomadaire
 *     tags: [Finance - Hebdo]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Revenus hebdomadaire
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
*                  lastWeekStats:
*                      type: object
*                      properties:
*                          semaine: 
*                              type: string
*                          revenus:
*                              type: integer
*                          depense:
*                              type: integer
*                  actualWeekStats:
*                      type: object
*                      properties:
*                           semaine: 
*                              type: string
*                           revenus:
*                               type: integer
*                           depense:
*                               type: integer
 */
financeRouter.get('/revenue/week',async (req:Request,res:Response)=>{
    const wr = await FinanceController.weeklyRevenue()
    res.status(200).json(wr)
})

export default financeRouter
import { Router, type Request, type Response } from "express";
import FinanceController from "../controller/finance/FinanceController.ts";
import { authAdmin, authMiddleware } from "../Middlewares/AuthMiddleware.ts";

const financeRouter:Router = Router()

/**
 * @swagger
 * /finance/bilan:
 *   get:
 *     summary: Bilan financière
 *     tags: [Finance]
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
 *                      type: number
 *                  depense:
 *                       type: number
 *                  variation:
 *                        type: string
 */
financeRouter.get('/bilan',authMiddleware, async (req:Request,res:Response)=>{
    const bilan = await FinanceController.bilanComplet(req.currentUser!)
    res.status(200).json(bilan)
})


/**
 * @swagger
 * /finance/revenus/week:
 *   get:
 *     summary: Revenus hebdomadaire
 *     tags: [Finance]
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
*                              type: number
*                          depense:
*                              type: number
*                  actualWeekStats:
*                      type: object
*                      properties:
*                           semaine: 
*                              type: string
*                           revenus:
*                               type: number
*                           depense:
*                               type: number
 */
financeRouter.get('/revenus/week',authMiddleware, async (req:Request,res:Response)=>{
    const wr = await FinanceController.weeklyRevenue(req.currentUser!)
    res.status(200).json(wr)
})

/**
 * @swagger
 * /finance/evolution/mois:
 *   get:
 *     summary: Evolution mensuelle
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Evolution mensuelle
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                    mois:
 *                      type: string
 *                    chiffreAffaires:
 *                      type: number
 *                    coutVentes:
 *                      type: number
 *                    marge:
 *                      type: number
 * 
 */
financeRouter.get('/evolution/mois',authMiddleware, async (req:Request,res:Response)=>{
    const wr = await FinanceController.evolutionMensuelle(req.currentUser!)
    res.status(200).json(wr)
})

export default financeRouter
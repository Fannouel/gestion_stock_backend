// src/router/pay.route.ts
import {Router, type Request, type Response} from 'express'
import { generateToken, validPay } from '../controller/admin/PayController.ts'
import { authMiddleware } from '../Middlewares/AuthMiddleware.ts'

const payRouter = Router()

/**
 * @swagger
 * /pay/getToken:
 *   post:
 *     summary: Generer token du paiement MVOLA
 *     tags: [MVOLA]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Prendre le token de paiement MVOLA
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Vente'
 */
payRouter.get('/getToken',authMiddleware,async(req:Request,res:Response)=>{
    console.log(req.body)
    try {
        const payment = await generateToken(req.body)
        res.status(200).json(payment)
    } catch (error:any) {
        console.error('Error in getToken:', error)
        res.status(500).json({ message: 'Internal server error', error: error.message })
    }
})

/**
 * @swagger
 * /pay/valid_payment/:
 *   post:
 *     summary: Valider un paiement
 *     tags: [MVOLA]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - description
 *               - customerNumber
 *             properties:
 *               nom:
 *                 amount: number
 *                 example: 100000
 *               description:
 *                 type: string
 *                 example: "Abonnement mensuel"
 *               customerNumber:
 *                 type: string
 *                 example: "0344444444"
 *     responses:
 *       201:
 *         description: Paiement créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Erreur de validation ou solde insuffisant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
payRouter.post('/valid_payment',async(req:Request,res:Response)=>{
    console.log(req.body)
    try {
        const payment = await validPay(req.body)
        res.status(200).json(payment)
    } catch (error:any) {
        console.error('Error in valid_payment:', error)
        res.status(500).json({ message: 'Internal server error', error: error.message })
    }
})

export default payRouter
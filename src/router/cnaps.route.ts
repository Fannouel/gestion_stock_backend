import { Router, type Request, type Response } from "express";
import CnapsController from "../controller/Cnaps/CnapsController.ts";
import { authMiddleware } from "../Middlewares/AuthMiddleware.ts";

const cnapsRouter = Router()

/**
 * @swagger
 * /cnaps/history/{id}:
 *   get:
 *     summary: Afficher l'historique des paiements Cnaps d'un personnel (année en cours)
 *     tags: [Cnaps]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Historique de paiements détaillée
 */
cnapsRouter.get('/history/:id',async(req:Request, res:Response)=>{
    try{
        const {id} = req.params
        res.status(200).send(await CnapsController.history(parseInt(id!)))
    }catch(error:any){
        res.status(500).send({
            succes: false,
            message: error
        })
    }
})

/**
 * @swagger
 * /cnaps/pay:
 *   post:
 *     summary: Enregistrer un paiement Cnaps
 *     tags: [Cnaps]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idUser
 *               - montantEmploye
 *               - montantEmployeur
 *               - notes
 *               - mois
 *             properties:
 *               mois:
 *                 type: string
 *                 example: "Décembre"
 *               notes:
 *                 type: string
 *                 example: "Cotisation sociale et assurance"
 *               idUser:
 *                 type: integer
 *                 example: 2
 *               montantEmploye:
 *                 type: integer
 *                 example: 5000
 *               montantEmployeur:
 *                 type: integer
 *                 example: 15000
 *     responses:
 *       201:
 *         description: Cnaps payé avec succès
 *       400:
 *         description: Solde insuffisant
 */
cnapsRouter.post('/pay',authMiddleware, async(req:Request, res:Response)=>{
    try{
        res.status(200).send(await CnapsController.pay(req.body,req.currentUser!))
    }catch(error:any){
        res.status(500).send({
            succes: false,
            message: error
        })
    }
})

export default cnapsRouter
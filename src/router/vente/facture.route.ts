import { Router, type Request, type Response } from "express";
import { authMiddleware } from "../../Middlewares/AuthMiddleware.ts";
import FactureController from "../../controller/vente/FactureController.ts";

const factureRouter = Router()

/**
 * @swagger
 * /vente/facture:
 *   get:
 *     summary: Lister tous les factures
 *     tags: [Ventes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des factures
 */
factureRouter.get('/',authMiddleware,async (req:Request,res:Response)=>{
    const factures = await FactureController.list(req.currentUser!)
    res.status(200).send(factures)
})

/**
 * @swagger
 * /vente/facture/pay/{id}:
 *   patch:
 *     summary: Lister tous les factures
 *     tags: [Ventes]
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
 *         description: Liste des factures
 */
factureRouter.get('/pay/:id',authMiddleware,async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const factures = await FactureController.payer(parseInt(id!))
        res.status(200).send(factures)
    }else{
        res.status(400).send({errorMessage:"id must be a number."})
    }
})

export default factureRouter
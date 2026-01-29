import { Router } from "express";
import type { Request, Response } from "express";
import VenteController from "../../controller/vente/VenteController.ts";
import { authMiddleware } from "../../Middlewares/AuthMiddleware.ts";

const produitsVRouter = Router()

/**
 * @swagger
 * /vente/produits/:
 *   get:
 *     summary: Liste tous les produits disponibles à la vente 
 *     tags: [Ventes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste les produits disponibles à la vente
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Produit'
 */
produitsVRouter.get('/',authMiddleware,async (req:Request,res:Response)=>{
    const produits = await VenteController.produitsVendables()
    res.status(200).json(produits)
})

export default produitsVRouter
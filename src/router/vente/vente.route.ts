import { Router , type Response, type Request } from "express";
import VenteController from "../../controller/vente/VenteController.ts";
import { authMiddleware } from "../../Middlewares/AuthMiddleware.ts";

const venteVRouter = Router()

/**
 * @swagger
 * /vente/:
 *   get:
 *     summary: Liste des ventes réalisés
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
 *                 $ref: '#/components/schemas/Vente'
 */
venteVRouter.get('/',authMiddleware, async (req:Request,res:Response)=>{
    const ventes = await VenteController.ventes()
    res.status(200).json(ventes)
})

export default venteVRouter
import { Router , type Request, type Response } from "express";
import VenteController from "../../controller/vente/VenteController.ts";
import { authMiddleware } from "../../Middlewares/AuthMiddleware.ts";
import { userInfo } from "os";

const bilanVRouter = Router()

/**
 * @swagger
 * /vente/bilan:
 *   get:
 *     summary: Bilan des ventes
 *     tags: [Ventes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bilan des ventes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                  chiffreAffaire:
 *                      type: integer
 *                  vente:
 *                       type: integer
 *                  stock:
 *                        type: integer
 */
bilanVRouter.get('/',authMiddleware,async (req:Request,res:Response)=>{
    const stats = await VenteController.bilan(req.currentUser!)
    res.status(200).json(stats)
})

export default bilanVRouter
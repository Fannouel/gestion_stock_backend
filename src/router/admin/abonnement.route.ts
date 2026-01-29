import { Router, type Response, type Request } from "express";
import { authAdmin } from "../../Middlewares/AuthMiddleware.ts";
import AbonnementController from "../../controller/admin/AbonnementController.ts";

const abonnementRouter = Router()

/**
 * @swagger
 * /admin/subscription/:
 *   get:
 *     summary: Lister les abonnements de l'entreprise
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Abonnements dans l'entreprise     
 */
abonnementRouter.get('/',authAdmin,async(req:Request,res:Response)=>{
    const abonnements = await AbonnementController.list(req.currentUser!)
    res.status(200).send(abonnements)
})


/**
 * @swagger
 * /admin/subscription/pay:
 *   post:
 *     summary: Payer l'abonnement de l'entreprise
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            type: object
 *            required:
 *              - idOffre
 *            properties:
 *              idOffre:
 *                type: number
 *              reference:
 *                type: string
 *     responses:
 *       200:
 *         description: Abonnement payé   
 */
abonnementRouter.post('/pay',authAdmin,async(req:Request,res:Response)=>{
    const abonnements = await AbonnementController.payer(req.body,req.currentUser!)
    res.status(200).send(abonnements)
})

export default abonnementRouter
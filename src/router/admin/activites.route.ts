import { Router, type Request, type Response } from "express";
import ActivityController from "../../controller/admin/ActivityController.ts";
import { allAdmin, authAdmin, justAdmin } from "../../Middlewares/AuthMiddleware.ts";

const activityRouter = Router()

/**
 * @swagger
 * /admin/activity/:
 *   get:
 *     summary: Lister les activités dans l'entreprise
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Activités dans l'entreprise     
 */
activityRouter.get('/',allAdmin, async (req:Request,res:Response)=>{
    const activities = await ActivityController.list(req.currentUser!)
    res.status(200).send(activities)
})

export default activityRouter
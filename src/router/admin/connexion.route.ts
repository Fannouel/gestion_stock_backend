import { Router, type Request, type Response } from "express";
import { authAdmin } from "../../Middlewares/AuthMiddleware.ts";
import ConnexionController from "../../controller/admin/ConnexionController.ts";

const connexionRouter = Router()

/**
 * @swagger
 * /admin/connexion/id/{id}:
 *   get:
 *     summary: Lister les authentifications d'un utilisateur
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       201:
 *         description: Historique de connexion d'un utilisateur
 *         content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *               $ref: '#/components/schemas/Authentications'
 *            
 */
connexionRouter.get('/id/:id',authAdmin,async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const connexions = await ConnexionController.getUserConnections(parseInt(id!),req.currentUser!)
        res.status(200).send(connexions)
    }else{
        res.status(400).send({errorMessage:"id must be a number."})
    }
})

/**
 * @swagger
 * /admin/connexion/active:
 *   get:
 *     summary: Lister les authentifications d'un utilisateur
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Historique de connexion d'un utilisateur
 *         content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *               $ref: '#/components/schemas/Authentications'
 *            
 */
connexionRouter.get('/active',authAdmin,async (req:Request,res:Response)=>{
    const active = await ConnexionController.getActiveSessions(req.currentUser!)
    res.status(200).send(active)
})

export default connexionRouter
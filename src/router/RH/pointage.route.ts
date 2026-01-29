import { Router, type Request, type Response } from "express";
import PointageController from "../../controller/RH/PointageController.ts";
import { authAdmin } from "../../Middlewares/AuthMiddleware.ts";

const pointageRouter = Router()

/**
 * @swagger
 * /rh/pointage/in/{id}:
 *   get:
 *     summary: Pointage entrée
 *     tags: [RH - Pointage]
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
 *         description: Pointage enregistré
 */
pointageRouter.get('/in/:id',authAdmin, async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const pointage = await PointageController.enter(parseInt(id!))
        res.status(200).send(pointage)
    }else{
        res.status(400).send({"Erreur":"Le paramètre id doit être un entier"})
    }
})

/**
 * @swagger
 * /rh/pointage/out/{id}:
 *   get:
 *     summary: Pointage sortie
 *     tags: [RH - Pointage]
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
 *         description: Sortie enregistrée
 */
pointageRouter.get('/out/:id',authAdmin, async (req:Request,res:Response)=>{
    const {id} = req.params
    const pointage = await PointageController.out(parseInt(id!))
    res.status(200).send(pointage)
})

/**
 * @swagger
 * /rh/pointage/registers/{id}:
 *   get:
 *     summary: Historique des pointages d'un personnel
 *     tags: [RH - Pointage]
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
 *         description: Liste des pointages
 */
pointageRouter.get('/registers/:id',authAdmin, async (req:Request,res:Response)=>{
    const {id} = req.params
    const pointages = await PointageController.pointRegister(parseInt(id!))
    res.status(200).send(pointages)
})

export default pointageRouter
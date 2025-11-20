import { Router, type Request, type Response } from "express";
import { authAdmin } from "../../Middlewares/AuthMiddleware.ts";
import CongeController from "../../controller/RH/CongeController.ts";

const congeRouter = Router()


/**
 * @swagger
 * /rh/conge/:
 *   post:
 *     summary: Donner un congé à un personnel
 *     tags: [RH - Conge]
 *     security:
 *       - bearerAuth: []
*     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            type: object
 *            required:
 *              - idUser
 *              - dateDebut
 *              - dateFin
 *            properties:
 *              dateDebut:
 *                type: string
 *              datefin:
 *                type: string
 *              idUser:
 *                type: integer
 *     responses:
 *       201:
 *         description: Congé ajouté
 */
congeRouter.post('/conge/',authAdmin,async(req:Request,res:Response)=>{
    const conge = await CongeController.ajouterConge(req.body,req.currentUser!)
    res.send(conge).status(201)
})

/**
 * @swagger
 * /rh/conge/cancel/{id}:
 *   patch:
 *     summary: Annuler un congé.
 *     tags: [RH - Conge]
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
 *         description: Congé annulé
 */
congeRouter.post('/conge/cacncel/:id',authAdmin,async(req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const annulation = await CongeController.annulerConge(parseInt(id!),req.currentUser!)
        res.send(annulation).status(201)
    }else{
        res.status(400).send({error:"id must be a number."})
    }
})

export default congeRouter
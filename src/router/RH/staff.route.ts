import express, { type Request, type Response } from "express"
import { absents, getAllUsers, getUserById, presents } from "../../controller/RH/UserController.ts"
import type { UserPost } from "../../interfaces/interfaces.ts"
import { authAdmin, authMiddleware } from "../../Middlewares/AuthMiddleware.ts"


const staffRouter = express.Router()


/**
 * @swagger
*   /rh/staff/:
 *   get:
 *     summary: Liste tout le personnel de l'entreprise utilisant l'application
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste du personnel
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 */
staffRouter.get('/',authAdmin,async (req:Request,res:Response)=>{
    const allUsers = await getAllUsers(req.currentUser!)
    res.send(allUsers).status(200)
})

/**
 * @swagger
*   /rh/staff/id/{id}:
 *   get:
 *     summary: Afficher l'utilisateur avec son ID
 *     tags: [RH - Staff]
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
 *         description: Utilisateur avec son ID
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 */
staffRouter.get('/id/:id',authAdmin,async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const user = await getUserById(parseInt(id!),req.currentUser!)
        res.status(200).send(user)
    }else{
        res.status(300).send({error:"Parameter id of type number expected."})
    }
})

/**
 * @swagger
*   /rh/staff/profile/{id}:
 *   get:
 *     summary: Afficher l'utilisateur avec son ID
 *     tags: [RH - Staff]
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
 *         description: Utilisateur avec son ID
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 */
staffRouter.get('/profile/:id',authMiddleware,async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const user = await getUserById(parseInt(id!),req.currentUser!)
        res.status(200).send(user)
    }else{
        res.status(300).send({error:"Parameter id of type number expected."})
    }
})

/**
 * @swagger
 * /rh/staff/missed/:
 *   get:
 *     summary: Personnel absent
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Absents
 */
staffRouter.get('/missed/',authAdmin, async (req:Request,res:Response)=>{
    const missed = await absents(req.currentUser!)
    res.status(200).send(missed)
})

/**
 * @swagger
 * /rh/staff/present/:
 *   get:
 *     summary: Personnel présent
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Présents
 */
staffRouter.get('/present/',authAdmin, async (req:Request,res:Response)=>{
    const present = await presents(req.currentUser!)
    res.status(200).send(present)
})

export default staffRouter
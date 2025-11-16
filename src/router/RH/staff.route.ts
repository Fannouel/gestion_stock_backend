import express, { type Request, type Response } from "express"
import { absents, createNewUser, getAllUsers, presents, type UserPost } from "../../controller/RH/UserController.ts"


const staffRouter = express.Router()


/**
 * @swagger
 * /rh/staff:
 *   get:
 *     summary: Liste tout le personnel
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
staffRouter.get('/',async (req:Request,res:Response)=>{
    const allUsers = await getAllUsers()
    res.send(allUsers).status(200)
})

/**
 * @swagger
 * /rh/staff:
 *   post:
 *     summary: Ajouter un membre du staff
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserPost'
 *     responses:
 *       201:
 *         description: Staff créé
 */
staffRouter.post('/',async(req:Request,res:Response)=>{
    console.log(req.body)
    const newUser:UserPost = req.body
    const nouveau = await createNewUser(newUser)
    res.send(nouveau).status(201)
})

/**
 * @swagger
 * /rh/staff/missed:
 *   get:
 *     summary: Personnel absent
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Absents
 */
staffRouter.get('/missed', async (req:Request,res:Response)=>{
    const missed = await absents()
    res.status(200).send(missed)
})

/**
 * @swagger
 * /rh/staff/present:
 *   get:
 *     summary: Personnel présent
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Présents
 */
staffRouter.get('/present', async (req:Request,res:Response)=>{
    const present = await presents()
    res.status(200).send(present)
})

export default staffRouter
import { Router, type Request, type Response } from "express";
import { receiveMailFromClient } from "../utils/Mail/Mailer.ts";

const contactsRouter = Router()

// CREATE
/**
 * @swagger
 * /contacts/mail:
 *   post:
 *     summary: Envoi de mail depuis le client
 *     tags: [Contact]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            type: object
 *            required:
 *              - email
 *              - password
 *            properties:
 *              email:
 *                type: string
 *              text:
 *                type: string
 *     responses:
 *       201:
 *         description: Entreprise ajoutée
 *         content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Entreprise'
 *            
 */
contactsRouter.post('/mail',async (req:Request,res:Response)=>{
    const mailSent = await receiveMailFromClient(req.body)
    res.status(200).send({success:true,message:"Email envoyé avec succès.",data:mailSent})
})

export default contactsRouter
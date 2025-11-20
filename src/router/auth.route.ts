import { Router, type Request, type Response } from "express";
import AuthController from "../controller/Auth/AuthController.ts";
import { authMiddleware } from "../Middlewares/AuthMiddleware.ts";

const authRouter = Router()

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Connexion
 *     tags: [Auth]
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
 *              password:
 *                type: string
 *     responses:
 *       201:
 *         description: Reponse login (info utilisateur + token)
 *       500:
 *         description: Erreur serveur
 */
authRouter.post('/login', async (req:Request,res:Response)=>{
    console.log(req.body)
    const loginResponse = await AuthController.login(req.body,req)
    res.status(200).send(loginResponse)
})

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Création d'un compte utilisateur
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            type: object
 *            required:
 *              - nom
 *              - email
 *              - password
 *              - idProfession
 *              - role
 *            properties:
 *              email:
 *                type: string
 *              password:
 *                type: string
 *              nom:
 *                type: string
 *              idProfession:
 *                type: integer
 *              role:
 *                type: string
 *     responses:
 *       201:
 *         description: Compte utilisateur créé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       500:
 *         description: Erreur serveur
 */
authRouter.post('/register',async (req:Request,res:Response)=>{
    const registerResponse = await AuthController.register(req.body)
    res.status(201).send(registerResponse)
})


/**
 * @swagger
 * /auth/logout:
 *   get:
 *     summary: Déconnexion
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Déconnexion réussie
 *       500:
 *         description: Erreur serveur
 */
authRouter.get('/logout',authMiddleware,async(req:Request,res:Response)=>{
    const logoutResponse = await AuthController.logout(req.currentUser!)
    res.status(200).send(logoutResponse)
})

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Mot de passe oublié
 *     tags: [Auth]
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
 *            properties:
 *              email:
 *                type: string
 *     responses:
 *       200:
 *         description: Confirmation mail envoyé.
 *       500:
 *         description: Erreur serveur
 */
authRouter.post('/forgot-password', async (req:Request,res:Response)=>{
    const forgotPassword = await AuthController.forgotPassword(req.body,req.currentUser!)
    res.status(200).send(forgotPassword)
})

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Réinitialiser le mot de passe
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            type: object
 *            required:
 *              - newPassword
 *              - code
 *            properties:
 *              newPassword:
 *                type: string
 *              code:
 *                type: string
 *     responses:
 *       200:
 *         description: Confirmation mot de passe réinitialisé.
 *       500:
 *         description: Erreur serveur
 */
authRouter.post('/reset-password', async (req:Request,res:Response)=>{
    const reset = await AuthController.resetPassword(req.body,req.currentUser!)
    res.status(200).send(reset)
})

export default authRouter
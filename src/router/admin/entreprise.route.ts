import { Router, type Request, type Response } from "express";
import EntrepriseController from "../../controller/admin/EntrepriseController.ts";
import { authAdmin, supAdmin } from "../../Middlewares/AuthMiddleware.ts";

const EntrepriseRouter = Router()

// CREATE
/**
 * @swagger
 * /admin/entreprise:
 *   post:
 *     summary: Ajouter une nouvelle entreprise
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PostEntreprise'
 *     responses:
 *       201:
 *         description: Entreprise ajoutée
 *         content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Entreprise'
 *            
 */
EntrepriseRouter.post('/',supAdmin,async (req:Request,res:Response)=>{
    const newEntreprise = await EntrepriseController.add(req.body,req.currentUser!)
    res.status(201).send(newEntreprise)
})


/**
 * @swagger
 * /admin/entreprise:
 *   get:
 *     summary: Lister toutes les entreprises
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Liste des entreprises
 *         content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *               $ref: '#/components/schemas/Entreprise'
 *            
 */
EntrepriseRouter.get('/',authAdmin,async (req:Request,res:Response)=>{
    const entreprises = await EntrepriseController.list()
    res.status(200).send(entreprises)
})

/**
 * @swagger
 * /admin/entreprise/{id}:
 *   put:
 *     summary: Mettre à jour une entreprise
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PostEntreprise'
 *     responses:
 *       201:
 *         description: Mise à jour OK
 *         content:
 *         application/json:
 *           schema:
 *               $ref: '#/components/schemas/Entreprise'
 */
EntrepriseRouter.put('/:id',authAdmin,async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const entreprises = await EntrepriseController.modify(parseInt(id!),req.body,req.currentUser!)
        res.status(200).send(entreprises)
    }else{
        res.send(400).send({"Error":"id doit être de type number"})
    }
})

/**
 * @swagger
 * /admin/entreprise/mailer:
 *   post:
 *     summary: Configurer l'envoi de mail de l'entreprise
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
*     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       201:
 *         description: Envoi de mail configuré
 *            
 */
EntrepriseRouter.post('/mailer',authAdmin,async (req:Request,res:Response)=>{
    const mailer = await EntrepriseController.configMailer(req.body,req.currentUser!)
    res.status(201).send(mailer)
})

export default EntrepriseRouter
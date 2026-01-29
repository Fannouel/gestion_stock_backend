import { Router, type Response, type Request } from "express";
import { adminOnly, allAdmin, authAdmin, supAdmin, superAdmin } from "../../Middlewares/AuthMiddleware.ts";
import OfferController from "../../controller/admin/OffreController.ts";

const offerRouter = Router()

/**
 * @swagger
 * /admin/offre:
 *   get:
 *     summary: Lister toutes les offres d'abonnement
 *     tags: [SMART BUSINESS Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste d'offres
 *         content:
 *         application/json:
 *           schema:
 *               $ref: '#/components/schemas/Offre'
 *            
 */
offerRouter.get('/',allAdmin,async (req:Request, res: Response)=>{
    const offers = await OfferController.list()
    res.status(200).send(offers)
})

/**
 * @swagger
 * /admin/offre/{id}:
 *   get:
 *     summary: Afficher une offre d'abonnement
 *     tags: [SMART BUSINESS Admin]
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
 *         description: Offre 
 *         content:
 *         application/json:
 *           schema:
 *               $ref: '#/components/schemas/Offre'
 *            
 */
offerRouter.get('/:id',allAdmin,async (req:Request, res: Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const offers = await OfferController.listById(parseInt(id!))
        res.status(200).send(offers)
    }else{
        res.status(401).send({success:false,message:"Offre introuvable."})
    }
})


/**
 * @swagger
 * /admin/offre/:
 *   post:
 *     summary: Ajouter une offre d'abonnement
 *     tags: [SMART BUSINESS Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PostOffre'
 *     responses:
 *       201:
 *         description: Ajout d'offre réussi
 *         content:
 *         application/json:
 *           schema:
 *               $ref: '#/components/schemas/Offre'
 */
offerRouter.post('/',supAdmin,async (req:Request, res: Response)=>{
    const newoffer = await OfferController.add(req.body,req.currentUser!)
    res.status(200).send(newoffer)
})


/**
 * @swagger
 * /admin/offre/{id}:
 *   put:
 *     summary: Mettre à jour une offre d'abonnement
 *     tags: [SMART BUSINESS Admin]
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
 *             $ref: '#/components/schemas/PostOffre'
 *     responses:
 *       201:
 *         description: Mise à jour OK
 *         content:
 *         application/json:
 *           schema:
 *               $ref: '#/components/schemas/Offre'
 */
offerRouter.put('/:id',supAdmin,async (req:Request, res: Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const updatedOffer = await OfferController.update(parseInt(id!),req.body,req.currentUser!)
        res.status(200).send(updatedOffer)
    }else{
        res.status(400).send({error:"id must be a number"})
    }
})


/**
 * @swagger
 * /admin/offre/{id}:
 *   delete:
 *     summary: Supprimer une offre d'abonnement
 *     tags: [SMART BUSINESS Admin]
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
 *         description: Suppression réussie
 *         content:
 *         application/json:
 *           schema:
 *               $ref: '#/components/schemas/Offre'
 */
offerRouter.delete('/:id',supAdmin,async (req:Request, res: Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const deletedOffer = await OfferController.delete(parseInt(id!),req.currentUser!)
        res.status(201).send(deletedOffer)
    }else{
        res.status(400).send({error:"id must be a number"})
    }
})

export default offerRouter
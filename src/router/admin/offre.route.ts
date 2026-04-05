import { Router, type Response, type Request } from "express";
import { allAdmin, supAdmin } from "../../Middlewares/AuthMiddleware.ts";
import OfferController from "../../controller/admin/OffreController.ts";
import { authAdminMiddleware } from "../../Middlewares/AuthAdminMiddleware.ts";

const offerRouter = Router()

/**
 * @swagger
 * components:
 *   schemas:
 *     Offre:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         duree:
 *           type: string
 *           enum: [MENSUELLE, ANNUELLE]
 *           example: "MENSUELLE"
 *         formule:
 *           type: string
 *           enum: [STANDART, ESSENTIEL, PREMIUM, ESSAI]
 *           example: "PREMIUM"
 *         montant:
 *           type: integer
 *           example: 29900
 *         services:
 *           type: string
 *           example: "CRM, Facturation, Tableau de bord"
 *         nombreUtilisateurs:
 *           type: integer
 *           example: 10
 *     PostOffre:
 *       type: object
 *       required:
 *         - duree
 *         - montant
 *         - formule
 *         - services
 *         - nombreUtilisateurs
 *       properties:
 *         duree:
 *           type: string
 *           enum: [MENSUELLE, ANNUELLE]
 *           example: "MENSUELLE"
 *         montant:
 *           type: number
 *           example: 29900
 *         formule:
 *           type: string
 *           enum: [STANDART, ESSENTIEL, PREMIUM, ESSAI]
 *           example: "PREMIUM"
 *         services:
 *           type: string
 *           example: "CRM, Facturation, Tableau de bord"
 *         nombreUtilisateurs:
 *           type: integer
 *           example: 10
 */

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
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Offre'
 */
offerRouter.get('/', allAdmin, async (req: Request, res: Response) => {
    try {
        const offers = await OfferController.list()
        res.status(200).json(offers)
    } catch (error) {
        res.status(500).json({ success: false, message: error instanceof Error ? error.message : "Failed to list offers" })
    }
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
 *         description: ID de l'offre
 *     responses:
 *       200:
 *         description: Offre trouvée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Offre'
 *       404:
 *         description: Offre non trouvée
 */
offerRouter.get('/:id', allAdmin, async (req: Request, res: Response) => {
    const { id } = req.params
    if (!isNaN(parseInt(id!))) {
        try {
            const offer = await OfferController.listById(parseInt(id!))
            res.status(200).json(offer)
        } catch (error) {
            const status = error instanceof Error && error.message.includes("not found") ? 404 : 500
            res.status(status).json({ success: false, message: error instanceof Error ? error.message : "Failed to fetch offer" })
        }
    } else {
        res.status(400).json({ success: false, message: "Invalid offer ID" })
    }
})

/**
 * @swagger
 * /admin/offre:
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
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Offre'
 *       400:
 *         description: Données invalides
 */
offerRouter.post('/', authAdminMiddleware, async (req: Request, res: Response) => {
    try {
        const newOffer = await OfferController.add(req.body, req.currentAdmin!)
        res.status(201).json(newOffer)
    } catch (error) {
        res.status(400).json({ success: false, message: error instanceof Error ? error.message : "Failed to create offer" })
    }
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
 *         description: ID de l'offre
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PostOffre'
 *     responses:
 *       200:
 *         description: Mise à jour réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Offre'
 *       404:
 *         description: Offre non trouvée
 */
offerRouter.put('/:id', authAdminMiddleware, async (req: Request, res: Response) => {
    const { id } = req.params
    if (!isNaN(parseInt(id!))) {
        try {
            const updatedOffer = await OfferController.update(parseInt(id!), req.body, req.currentAdmin!)
            res.status(200).json(updatedOffer)
        } catch (error) {
            const status = error instanceof Error && error.message.includes("not found") ? 404 : 400
            res.status(status).json({ success: false, message: error instanceof Error ? error.message : "Failed to update offer" })
        }
    } else {
        res.status(400).json({ success: false, message: "Invalid offer ID" })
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
 *         description: ID de l'offre
 *     responses:
 *       200:
 *         description: Suppression réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Offre'
 *       404:
 *         description: Offre non trouvée
 *       400:
 *         description: Impossible de supprimer (abonnements actifs)
 */
offerRouter.delete('/:id', authAdminMiddleware, async (req: Request, res: Response) => {
    const { id } = req.params
    if (!isNaN(parseInt(id!))) {
        try {
            const deletedOffer = await OfferController.delete(parseInt(id!), req.currentAdmin!)
            res.status(200).json(deletedOffer)
        } catch (error) {
            const status = error instanceof Error 
                ? error.message.includes("not found") ? 404 
                : error.message.includes("Cannot delete") ? 400 : 500
                : 500
            res.status(status).json({ success: false, message: error instanceof Error ? error.message : "Failed to delete offer" })
        }
    } else {
        res.status(400).json({ success: false, message: "Invalid offer ID" })
    }
})

export default offerRouter
// routes/commande.route.ts
import { Router, type Request, type Response } from "express";
import VenteController from "../../controller/vente/VenteController.ts";
import CommandeController from "../../controller/vente/CommandeController.ts";
import { authAdmin, authMiddleware } from "../../Middlewares/AuthMiddleware.ts";
import { requireAbonnement } from "../../Middlewares/AbonnementMiddleware.ts";

const commandeRouter = Router();

/**
 * @swagger
 * /vente/commande:
 *   get:
 *     summary: Liste toutes les commandes
 *     tags: [Ventes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des commandes
 */
commandeRouter.get('/',authMiddleware, async (req: Request, res: Response) => {
  const commande = await CommandeController.commandes(req.currentUser!);
  res.status(200).json(commande);
});

/**
 * @swagger
 * /vente/commande/{id}:
 *   get:
 *     summary: Prendre une commande par son id
 *     tags: [Ventes]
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
 *         description: Produit trouvé
    *       content:
    *         application/json:
    *           schema:
    *             $ref: '#/components/schemas/CommandePost'
 */
commandeRouter.get('/:id',authMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!isNaN(parseInt(id!))) {
    const commande = await CommandeController.commandeById(parseInt(id!),req.currentUser!);
    res.status(201).json(commande);
  } else {
    res.status(400).json({ error: "Parameter id must be a number" });
  }
})

/**
 * @swagger
 * /vente/commande:
 *   post:
 *     summary: Créer une commande
 *     tags: [Ventes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CommandePost'
 *     responses:
 *       200:
 *         description: Commande créée
 */
commandeRouter.post('/', authMiddleware,requireAbonnement, async (req: Request, res: Response) => {
  const commande = await CommandeController.create(req.body,req.currentUser!);
  res.status(200).json(commande);
});

/**
 * @swagger
 * /vente/commande/pay/{id}:
 *   patch:
 *     summary: Marquer une commande comme payée (valide + paye la facture)
 *     description: Valide la commande, sort le stock et marque la facture comme payée
 *     tags: [Ventes]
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
 *         description: Commande marquée comme payée avec succès
 *       400:
 *         description: ID invalide
 *       404:
 *         description: Commande non trouvée
 */
commandeRouter.patch('/pay/:id', authMiddleware,requireAbonnement, async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!id || isNaN(parseInt(id))) {
    return res.status(400).json({ error: "L'ID de la commande est requis et doit être un nombre" });
  }

  try {
    const commande = await CommandeController.pay(parseInt(id), req.currentUser!);
    res.status(200).json(commande);
  } catch (error: any) {
    console.error("Erreur paiement commande:", error.message);
    res.status(400).json({ message: error.message || "Impossible de marquer comme payée" });
  }
});

/**
 * @swagger
 * /vente/commande/id/{id}:
 *   put:
 *     summary: Mettre à jour une commande
 *     tags: [Ventes]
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
 *             $ref: '#/components/schemas/CommandePost'
 *     responses:
 *       201:
 *         description: Mise à jour OK
 */
commandeRouter.put('/:id', authMiddleware,requireAbonnement, async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!isNaN(parseInt(id!))) {
    const commande = await CommandeController.update(parseInt(id!), req.body,req.currentUser!);
    res.status(201).json(commande);
  } else {
    res.status(400).json({ error: "Parameter id must be a number" });
  }
});

/**
 * @swagger
 * /vente/commande/{id}:
 *   delete:
 *     summary: Annuler une commande
 *     tags: [Ventes]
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
 *         description: Commande annulée
 */
commandeRouter.delete('/:id', authAdmin,requireAbonnement, async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!isNaN(parseInt(id!))) {
    const commande = await CommandeController.cancel(parseInt(id!),req.currentUser!);
    res.status(201).json(commande);
  } else {
    res.status(400).json({ error: "Parameter id must be a number" });
  }
});

/**
 * @swagger
 * /vente/commande/valid/{id}:
 *   get:
 *     summary: Valider une commande
 *     tags: [Ventes]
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
 *         description: Commande validée
 */
commandeRouter.get('/valid/:id', authMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!isNaN(parseInt(id!))) {
    const commande = await CommandeController.valid(parseInt(id!),req.currentUser!);
    res.status(201).json(commande);
  } else {
    res.status(400).json({ error: "Parameter id must be a number" });
  }
});

export default commandeRouter;
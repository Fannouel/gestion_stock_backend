// src/router/stock/transaction.routes.ts
import express, { type Request, type Response, type NextFunction } from "express";
import { TransactionController } from "../../controller/stock/transactionsController.ts";
import { authMiddleware, adminOnly } from "../../Middlewares/AuthMiddleware.ts";
import { requireAbonnement } from "../../Middlewares/AbonnementMiddleware.ts";

const TransactionRouter = express.Router();

const validateTransactionId = (req: Request, res: Response, next: NextFunction) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "L'ID de la transaction doit être un entier positif" });
  }
  (req as any).transactionId = id;
  next();
};

/**
 * @swagger
 * tags:
 *   - name: Stock - Mouvement
 *     description: Gestion des mouvements de stock (ventes / corrections)
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Transaction:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 42
 *         type:
 *           type: string
 *           enum: [ENTREE, SORTIE]
 *           example: "SORTIE"
 *         quantite:
 *           type: integer
 *           example: 10
 *         prixUnitaire:
 *           type: number
 *           example: 85000
 *         transport:
 *           type: number
 *           example: 0
 *         ref:
 *           type: string
 *           example: "S1714000000000"
 *         date:
 *           type: string
 *           format: date-time
 *         produitId:
 *           type: integer
 *           example: 3
 *         produit:
 *           type: object
 *           properties:
 *             nom:
 *               type: string
 *             numero:
 *               type: string
 *             quantite:
 *               type: integer
 *
 *     TransactionPost:
 *       type: object
 *       required: [type, quantite, prixUnitaire, produitId]
 *       properties:
 *         type:
 *           type: string
 *           enum: [ENTREE, SORTIE]
 *           description: |
 *             SORTIE = vente (crédite le compte, réduit le stock via FIFO).
 *             ENTREE = réapprovisionnement direct sans choix d'entrepôt —
 *             préférer POST /stock/produit/{id}/reapprovisionner.
 *         quantite:
 *           type: integer
 *           minimum: 1
 *         prixUnitaire:
 *           type: number
 *           minimum: 0.01
 *         produitId:
 *           type: integer
 *         transport:
 *           type: number
 *           default: 0
 *           description: Frais de transport unitaires (ENTREE uniquement)
 */

/**
 * @swagger
 * /stock/mouvement/:
 *   post:
 *     summary: Enregistrer un mouvement de stock
 *     description: |
 *       **SORTIE (vente)** — flux principal :
 *         - Vérifie que le stock est suffisant
 *         - Réduit le Stock via FIFO (lignes triées par dateDepot)
 *         - Décrémente Produit.quantite
 *         - Crédite le compte entreprise
 *
 *       **ENTREE** — réapprovisionnement rapide sans choix d'entrepôt.
 *       Pour choisir l'entrepôt de destination, utiliser
 *       `POST /stock/produit/{id}/reapprovisionner`.
 *     tags: [Stock - Mouvement]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TransactionPost'
 *           examples:
 *             vente:
 *               summary: Vente de 10 unités
 *               value:
 *                 type: "SORTIE"
 *                 quantite: 10
 *                 prixUnitaire: 85000
 *                 produitId: 3
 *             reapproEntree:
 *               summary: Réapprovisionnement rapide (sans entrepôt)
 *               value:
 *                 type: "ENTREE"
 *                 quantite: 50
 *                 prixUnitaire: 75000
 *                 produitId: 3
 *                 transport: 500
 *     responses:
 *       201:
 *         description: Mouvement enregistré avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       400:
 *         description: Quantité ou prix invalide, stock ou solde insuffisant
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Stock insuffisant — disponible : 5, demandé : 10"
 */
TransactionRouter.post("/", authMiddleware, requireAbonnement, async (req: Request, res: Response) => {
  try {
    const result = await TransactionController.create(req.body, req.currentUser!);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /stock/mouvement/:
 *   get:
 *     summary: Lister tous les mouvements de l'entreprise
 *     tags: [Stock - Mouvement]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste triée par date décroissante
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Transaction'
 */
TransactionRouter.get("/", authMiddleware, async (req: Request, res: Response) => {
  const transactions = await TransactionController.findAll(req.currentUser!);
  res.json(transactions);
});

/**
 * @swagger
 * /stock/mouvement/{id}:
 *   get:
 *     summary: Récupérer une transaction par ID
 *     tags: [Stock - Mouvement]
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
 *         description: Transaction trouvée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Transaction'
 *       404:
 *         description: Transaction introuvable
 */
TransactionRouter.get("/:id", authMiddleware, validateTransactionId, async (req: Request, res: Response) => {
  const result = await TransactionController.findById((req as any).transactionId);
  if (!result.success) return res.status(404).json(result);
  res.json(result.data);
});

/**
 * @swagger
 * /stock/mouvement/{id}:
 *   patch:
 *     summary: Corriger une transaction (quantité et/ou prix unitaire)
 *     description: Recalcule automatiquement le solde entreprise après la correction.
 *     tags: [Stock - Mouvement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               quantite:
 *                 type: integer
 *                 minimum: 1
 *               prixUnitaire:
 *                 type: number
 *                 minimum: 0.01
 *     responses:
 *       200:
 *         description: Transaction corrigée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       400:
 *         description: Aucune donnée ou transaction introuvable
 */
TransactionRouter.patch("/:id", authMiddleware, validateTransactionId, requireAbonnement, async (req: Request, res: Response) => {
  try {
    const result = await TransactionController.update((req as any).transactionId, req.body, req.currentUser!);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /stock/mouvement/{id}:
 *   delete:
 *     summary: Annuler une transaction (inversion complète du mouvement)
 *     description: |
 *       Inverse le mouvement de stock et le solde :
 *       - **ENTREE annulée** → retire la quantité du Stock (FIFO), décrémente Produit.quantite, recrédite le compte
 *       - **SORTIE annulée** → remet la quantité dans le Stock (dernière ligne), incrémente Produit.quantite, débite le compte
 *
 *       Impossible si le stock deviendrait négatif après annulation.
 *     tags: [Stock - Mouvement]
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
 *         description: Transaction annulée, mouvement inversé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       400:
 *         description: Annulation impossible (stock deviendrait négatif)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Suppression impossible : le stock deviendrait négatif."
 */
TransactionRouter.delete(
  "/:id",
  authMiddleware,
  adminOnly,
  validateTransactionId,
  requireAbonnement,
  async (req: Request, res: Response) => {
    try {
      const result = await TransactionController.delete((req as any).transactionId, req.currentUser!);
      res.status(result.success ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }
);

export default TransactionRouter;
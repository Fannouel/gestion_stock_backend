// src/router/stock/transaction.routes.ts
import express, { type Request, type Response, type NextFunction } from "express";
import { TransactionController } from "../../controller/stock/transactionsController.ts";
import { authMiddleware, adminOnly } from "../../Middlewares/AuthMiddleware.ts";

const TransactionRouter = express.Router();

// Middleware de validation d'ID
const validateTransactionId = (req: Request, res: Response, next: NextFunction) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: "L'ID de la transaction doit être un entier positif" });
  }
  (req as any).transactionId = id;
  next();
};

/**
 * @swagger
 * tags:
 *   - name: Stock - Mouvement
 *     description: Gestion des entrées et sorties de stock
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
 *           example: "ENTREE"
 *         quantite:
 *           type: integer
 *           example: 50
 *         prixUnitaire:
 *           type: number
 *           example: 75000
 *         transport:
 *           type: number
 *           example: 25000
 *         ref:
 *           type: string
 *           example: "E12345"
 *         date:
 *           type: string
 *           format: date-time
 *         produitId:
 *           type: integer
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
 *       required:
 *         - type
 *         - quantite
 *         - prixUnitaire
 *         - produitId
 *       properties:
 *         type:
 *           type: string
 *           enum: [ENTREE, SORTIE]
 *           description: Type de mouvement
 *         quantite:
 *           type: integer
 *           minimum: 1
 *           description: Quantité déplacée
 *         prixUnitaire:
 *           type: number
 *           minimum: 0.01
 *           description: Prix unitaire au moment du mouvement
 *         produitId:
 *           type: integer
 *           description: ID du produit concerné
 *         transport:
 *           type: number
 *           description: Frais de transport (uniquement pour les entrées)
 *           default: 0
 *
 *     ApiResponse:
 *       type: object
 *       required: [success]
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           oneOf:
 *             - $ref: '#/components/schemas/Transaction'
 *             - type: array
 *               items:
 *                 $ref: '#/components/schemas/Transaction'
 *           description: Présent si success = true
 *         message:
 *           type: string
 *           nullable: true
 *       examples:
 *         success:
 *           summary: Succès
 *           value:
 *             success: true
 *             data:
 *               id: 42
 *               type: "ENTREE"
 *               quantite: 100
 *               prixUnitaire: 75000
 *               ref: "E98765"
 *               produit: { nom: "Riz parfumé", numero: "RIZ-001", quantite: 300 }
 *         error:
 *           summary: Erreur
 *           value:
 *             success: false
 *             message: "Stock insuffisant. Disponible: 50, Demandé: 100"
 */

/**
 * @swagger
 * /stock/mouvement/:
 *   post:
 *     summary: Enregistrer un mouvement de stock (entrée ou sortie)
 *     description: |
 *       - ENTREE : déduit du solde entreprise, augmente le stock
 *       - SORTIE : crédite le solde, diminue le stock (met à jour prixVente du produit)
 *     tags: [Stock - Mouvement]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TransactionPost'
 *     responses:
 *       201:
 *         description: Mouvement enregistré avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Erreur (quantité invalide, stock/solde insuffisant, etc.)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
TransactionRouter.post("/", authMiddleware, async (req: Request, res: Response) => {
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
 *     summary: Lister tous les mouvements de stock de l'entreprise
 *     tags: [Stock - Mouvement]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des transactions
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
 *         description: Transaction non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
TransactionRouter.get("/:id", authMiddleware, validateTransactionId, async (req: Request, res: Response) => {
  const result = await TransactionController.findById((req as any).transactionId);
  if (!result.success) {
    return res.status(404).json(result);
  }
  res.json(result.data);
});

/**
 * @swagger
 * /stock/mouvement/{id}:
 *   patch:
 *     summary: Modifier une transaction (quantité et/ou prix unitaire)
 *     description: Recalcule automatiquement le solde entreprise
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
 *         description: Transaction mise à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Données invalides ou aucune modification
 */
TransactionRouter.patch("/:id", authMiddleware, validateTransactionId, async (req: Request, res: Response) => {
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
 *     summary: Supprimer une transaction (inversion du mouvement)
 *     description: |
 *       Annule le mouvement :
 *       - ENTREE → retire du stock, recrédite le compte
 *       - SORTIE → remet en stock, débit du compte
 *       Impossible si le stock deviendrait négatif.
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
 *         description: Transaction supprimée (mouvement inversé)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Suppression impossible (stock négatif, etc.)
 */
TransactionRouter.delete(
  "/:id",
  authMiddleware,
  adminOnly,
  validateTransactionId,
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
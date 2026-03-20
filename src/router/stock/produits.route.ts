// src/router/stock/produits.route.ts
import express, { type Request, type Response, type NextFunction } from "express";
import { ProduitController } from "../../controller/stock/produitsController.ts";
import { authMiddleware, authAdmin } from "../../Middlewares/AuthMiddleware.ts";

const ProduitRouter = express.Router();

// Middleware de validation de l'ID
const validateProductId = (req: Request, res: Response, next: NextFunction) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: "L'ID du produit doit être un entier positif valide" });
  }
  (req as any).productId = id;
  next();
};

/**
 * @swagger
 * tags:
 *   - name: Stock - Produits
 *     description: Gestion des produits en stock
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Produit:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         nom:
 *           type: string
 *           example: "Riz parfumé"
 *         numero:
 *           type: string
 *           example: "RIZ-001"
 *         prixAchat:
 *           type: number
 *           example: 75000
 *         prixVente:
 *           type: number
 *           example: 85000
 *         type:
 *           type: string
 *           enum: [alimentaire, boisson, hygiène, autre]
 *           example: "alimentaire"
 *         quantite:
 *           type: integer
 *           example: 100
 *         idEntreprise:
 *           type: integer
 *           example: 1
 *       required:
 *         - id
 *         - nom
 *         - numero
 *         - prixAchat
 *         - type
 *         - quantite
 *         - idEntreprise
 *
 *     ApiResponse:
 *       type: object
 *       required:
 *         - success
 *       properties:
 *         success:
 *           type: boolean
 *           description: Indique si l'opération a réussi
 *         data:
 *           $ref: '#/components/schemas/Produit'
 *           description: Présent uniquement si success = true
 *         message:
 *           type: string
 *           nullable: true
 *           description: Message d'erreur ou information complémentaire
 *       examples:
 *         success:
 *           summary: Opération réussie
 *           value:
 *             success: true
 *             data:
 *               id: 1
 *               nom: "Riz parfumé"
 *               numero: "RIZ-001"
 *               prixAchat: 75000
 *               prixVente: 85000
 *               type: "alimentaire"
 *               quantite: 100
 *               idEntreprise: 1
 *         error:
 *           summary: Échec de l'opération
 *           value:
 *             success: false
 *             message: "Solde insuffisant solde: 50000, Achat: 7500000"
 */

/**
 * @swagger
 * /stock/produit/:
 *   post:
 *     summary: Créer un produit + entrée en stock (déduit du compte)
 *     description: Crée un produit et enregistre une transaction d'entrée. Déduit le montant total (prix × qty + transport) du solde entreprise.
 *     tags: [Stock - Produits]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nom
 *               - numero
 *               - prix
 *               - type
 *               - idEntreprise
 *             properties:
 *               nom:
 *                 type: string
 *                 example: "Riz parfumé"
 *               numero:
 *                 type: string
 *                 example: "RIZ-001"
 *               prix:
 *                 type: number
 *                 description: Prix d'achat unitaire
 *                 example: 75000
 *               vente:
 *                 type: number
 *                 description: Prix de vente initial (optionnel)
 *                 example: 85000
 *               transport:
 *                 type: number
 *                 description: Frais de transport par unité (optionnel, défaut 0)
 *                 example: 500
 *               type:
 *                 type: string
 *                 enum: [alimentaire, boisson, hygiène, autre]
 *               quantite:
 *                 type: integer
 *                 description: Quantité entrée en stock (défaut 0)
 *                 example: 100
 *               idEntreprise:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Produit créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Erreur de validation ou solde insuffisant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
ProduitRouter.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const result = await ProduitController.create(req.body, req.currentUser!);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /stock/produit/:
 *   get:
 *     summary: Lister tous les produits de l'entreprise
 *     tags: [Stock - Produits]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste complète des produits
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Produit'
 */
ProduitRouter.get("/", authMiddleware, async (req: Request, res: Response) => {
  const produits = await ProduitController.findAll(req.currentUser!);
  res.json(produits);
});

/**
 * @swagger
 * /stock/produit/sales:
 *   get:
 *     summary: Lister tous les produits de l'entreprise
 *     tags: [Stock - Produits]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste complète des produits
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Produit'
 */
ProduitRouter.get("/sales", authMiddleware, async (req: Request, res: Response) => {
  const produits = await ProduitController.findAllForSales(req.currentUser!);
  res.json(produits);
});

/**
 * @swagger
 * /stock/produit/alerts:
 *   get:
 *     summary: Produits en rupture de stock (quantité = 0)
 *     tags: [Stock - Produits]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des produits épuisés
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Produit'
 */
ProduitRouter.get("/alerts", authMiddleware, async (req: Request, res: Response) => {
  const produits = await ProduitController.findEpuisedProducts(req.currentUser!);
  res.json(produits);
});

/**
 * @swagger
 * /stock/produit/{id}:
 *   get:
 *     summary: Récupérer un produit par ID
 *     tags: [Stock - Produits]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du produit
 *     responses:
 *       200:
 *         description: Produit trouvé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Produit'
 *       404:
 *         description: Produit non trouvé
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
 *                   example: "Produit non trouvé"
 */
ProduitRouter.get("/:id", authMiddleware, validateProductId, async (req: Request, res: Response) => {
  const produit = await ProduitController.findById((req as any).productId);
  if (!produit) {
    return res.status(404).json({ success: false, message: "Produit non trouvé" });
  }
  res.json(produit);
});

/**
 * @swagger
 * /stock/produit/{id}:
 *   patch:
 *     summary: Mettre à jour un produit (admin uniquement)
 *     tags: [Stock - Produits]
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
 *               nom:
 *                 type: string
 *               prixAchat:
 *                 type: number
 *               prixVente:
 *                 type: number
 *               type:
 *                 type: string
 *                 enum: [alimentaire, boisson, hygiène, autre]
 *               quantite:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Produit mis à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Erreur de validation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
ProduitRouter.patch("/:id", authAdmin, validateProductId, async (req: Request, res: Response) => {
  try {
    const result = await ProduitController.update((req as any).productId, req.body, req.currentUser!);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /stock/produit/sp/{id}:
 *   post:
 *     summary: Définir ou modifier le prix de vente (admin uniquement)
 *     tags: [Stock - Produits]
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
 *             type: object
 *             required: [prix]
 *             properties:
 *               prix:
 *                 type: number
 *                 example: 92000
 *     responses:
 *       201:
 *         description: Prix de vente mis à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Produit'
 */
ProduitRouter.post("/sp/:id", authAdmin, validateProductId, async (req: Request, res: Response) => {
  const { prix } = req.body;
  if (typeof prix !== "number" || prix < 0) {
    return res.status(400).json({ success: false, message: "Le prix doit être un nombre positif" });
  }
  try {
    const produit = await ProduitController.addSoldPrice((req as any).productId, prix, req.currentUser!);
    res.status(201).json(produit);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /stock/produit/{id}:
 *   delete:
 *     summary: Supprimer un produit (admin uniquement)
 *     description: Impossible si le produit a des transactions associées
 *     tags: [Stock - Produits]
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
 *         description: Produit supprimé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Suppression impossible (transactions existantes)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
ProduitRouter.delete("/:id", authAdmin, validateProductId, async (req: Request, res: Response) => {
  try {
    const result = await ProduitController.delete((req as any).productId, req.currentUser!);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default ProduitRouter;
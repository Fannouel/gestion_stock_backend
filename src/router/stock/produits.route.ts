// src/router/stock/produits.route.ts
import express, { type Request, type Response, type NextFunction } from "express";
import { ProduitController } from "../../controller/stock/produitsController.ts";
import { authMiddleware, authAdmin } from "../../Middlewares/AuthMiddleware.ts";
import { requireAbonnement } from "../../Middlewares/AbonnementMiddleware.ts";

const ProduitRouter = express.Router();

const validateProductId = (req: Request, res: Response, next: NextFunction) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "L'ID du produit doit être un entier positif valide" });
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
 *           example: "alimentaire"
 *         quantite:
 *           type: integer
 *           example: 100
 *         idEntreprise:
 *           type: integer
 *           example: 1
 *       required: [id, nom, numero, prixAchat, type, quantite, idEntreprise]
 *
 *     ApiResponse:
 *       type: object
 *       required: [success]
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           $ref: '#/components/schemas/Produit'
 *         message:
 *           type: string
 *           nullable: true
 */

/**
 * @swagger
 * /stock/produit/:
 *   post:
 *     summary: Créer un produit avec son stock initial
 *     description: |
 *       Crée un nouveau produit, upsert l'entrepôt (ville + zone),
 *       crée la ligne Stock, puis enregistre une transaction ENTREE.
 *       Déduit le montant total (prix × qty + transport) du solde si paiement CASH.
 *     tags: [Stock - Produits]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nom, numero, prix, type, idEntreprise, method, finalite,
 *                        nom_fournisseur, telephone_fournisseur, nif, stat,
 *                        email_fournisseur, ville_entrepot, zone_entrepot]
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
 *                 description: Frais de transport par unité (défaut 0)
 *                 example: 500
 *               type:
 *                 type: string
 *                 example: "alimentaire"
 *               quantite:
 *                 type: integer
 *                 description: Quantité initiale en stock (défaut 0)
 *                 example: 100
 *               idEntreprise:
 *                 type: integer
 *                 example: 1
 *               method:
 *                 type: string
 *                 enum: [CASH, CREDIT, BANK, MOBILE_MONEY, CHECK]
 *                 example: "CASH"
 *               finalite:
 *                 type: string
 *                 enum: [MATIERE_PREMIERE, VENTE]
 *                 example: "VENTE"
 *               nom_fournisseur:
 *                 type: string
 *                 example: "Société Rizière"
 *               telephone_fournisseur:
 *                 type: string
 *                 example: "0340000000"
 *               nif:
 *                 type: string
 *                 example: "1234567"
 *               stat:
 *                 type: string
 *                 example: "12345"
 *               email_fournisseur:
 *                 type: string
 *                 example: "contact@riziere.mg"
 *               ville_entrepot:
 *                 type: string
 *                 example: "Antananarivo"
 *               zone_entrepot:
 *                 type: string
 *                 example: "Zone industrielle"
 *     responses:
 *       201:
 *         description: Produit créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Solde insuffisant ou numéro de produit déjà existant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
ProduitRouter.post("/", authMiddleware, requireAbonnement, async (req: Request, res: Response) => {
  try {
    const result = await ProduitController.create(req.body, req.currentUser!);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /stock/produit/{id}/reapprovisionner:
 *   post:
 *     summary: Réapprovisionner un produit existant
 *     description: |
 *       Ajoute du stock à un produit déjà créé :
 *       - Crée ou incrémente la ligne Stock dans l'entrepôt choisi
 *       - Incrémente Produit.quantite
 *       - Enregistre une transaction ENTREE
 *       - Débite le compte si paiement CASH
 *     tags: [Stock - Produits]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du produit à réapprovisionner
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [idEntrepot, quantite, prixAchat, transport, method]
 *             properties:
 *               idEntrepot:
 *                 type: integer
 *                 description: ID de l'entrepôt de destination
 *                 example: 2
 *               quantite:
 *                 type: integer
 *                 minimum: 1
 *                 description: Quantité à ajouter
 *                 example: 50
 *               prixAchat:
 *                 type: number
 *                 description: Prix d'achat unitaire lors de ce réapprovisionnement
 *                 example: 76000
 *               transport:
 *                 type: number
 *                 description: Frais de transport par unité
 *                 example: 500
 *               method:
 *                 type: string
 *                 enum: [CASH, CREDIT, BANK, MOBILE_MONEY, CHECK]
 *                 example: "CASH"
 *     responses:
 *       200:
 *         description: Réapprovisionnement effectué avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Solde insuffisant ou produit introuvable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: Produit non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
ProduitRouter.post("/:id/reapprovisionner", authMiddleware, validateProductId, requireAbonnement, async (req: Request, res: Response) => {
  try {
    const result = await ProduitController.reapprovisionner(
      (req as any).productId,
      req.body,
      req.currentUser!
    );
    res.status(result.success ? 200 : 400).json(result);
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
 *         description: Liste complète des produits avec leurs stocks par entrepôt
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
 *     summary: Lister les produits destinés à la vente
 *     tags: [Stock - Produits]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des produits avec finalite = VENTE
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
 *     responses:
 *       200:
 *         description: Produit trouvé avec ses transactions, commandes et stocks
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Produit'
 *       404:
 *         description: Produit non trouvé
 */
ProduitRouter.get("/:id", authMiddleware, validateProductId, async (req: Request, res: Response) => {
  const produit = await ProduitController.findById((req as any).productId);
  if (!produit) return res.status(404).json({ success: false, message: "Produit non trouvé" });
  res.json(produit);
});

/**
 * @swagger
 * /stock/produit/{id}:
 *   patch:
 *     summary: Mettre à jour les informations d'un produit (admin uniquement)
 *     description: Modifie uniquement les métadonnées du produit (nom, prix, type…). Ne touche pas au stock.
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
 *               prix:
 *                 type: number
 *               vente:
 *                 type: number
 *               type:
 *                 type: string
 *               finalite:
 *                 type: string
 *                 enum: [MATIERE_PREMIERE, VENTE]
 *               paiement:
 *                 type: string
 *                 enum: [CASH, CREDIT, BANK, MOBILE_MONEY, CHECK]
 *     responses:
 *       200:
 *         description: Produit mis à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Produit introuvable ou données invalides
 */
ProduitRouter.patch("/:id", authAdmin, validateProductId, requireAbonnement, async (req: Request, res: Response) => {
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
 *       400:
 *         description: Prix invalide
 */
ProduitRouter.post("/sp/:id", authAdmin, validateProductId, requireAbonnement, async (req: Request, res: Response) => {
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
 *     description: |
 *       Impossible si le produit a des transactions de vente (SORTIE).
 *       Supprime toutes les transactions ENTREE liées, inverse le stock,
 *       et recrédite le compte.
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
 *         description: Suppression impossible (ventes existantes)
 */
ProduitRouter.delete("/:id", authAdmin, validateProductId, requireAbonnement, async (req: Request, res: Response) => {
  try {
    const result = await ProduitController.delete((req as any).productId, req.currentUser!);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default ProduitRouter;
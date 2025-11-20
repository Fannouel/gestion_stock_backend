// routes/transaction.routes.ts
import express, { type Request, type Response } from "express";
import { prisma, ProduitController } from "../../controller/stock/produitsController.ts";
import { adminOnly, authMiddleware } from "../../Middlewares/AuthMiddleware.ts";

const ProduitRouter = express.Router();

/**
 * @swagger
 * /stock/produit/:
 *   post:
 *     summary: Créer un nouveau produit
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
 *               - prixAchat
 *               - prixVente
 *               - type
 *               - quantite
 *             properties:
 *               nom:
 *                 type: string
 *                 example: "Riz parfumé"
 *               numero:
 *                 type: string
 *                 example: "RIZ-001"
 *               prixAchat:
 *                 type: integer
 *                 example: 75000
 *               prixVente:
 *                 type: integer
 *                 example: 85000
 *               type:
 *                 type: string
 *                 enum: [alimentaire, boisson, hygiène, autre]
 *                 example: "alimentaire"
 *               quantite:
 *                 type: integer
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
 *               $ref: '#/components/schemas/Produit'
 *       400:
 *         description: Erreur de validation
 */
ProduitRouter.post("/",authMiddleware,async (req, res) => {
  try {
    const transaction = await ProduitController.create(req.body,req.currentUser!);
    res.status(201).json(transaction);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * @swagger
 * /stock/produit/company/{id}:
 *   get:
 *     summary: Liste tous les produits en stock dans l'entreprise identifiée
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
 *         description: Liste des produits en stock
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Produit'
 */
ProduitRouter.get("/company/:id", async (req: Request, res: Response) => {
  const {id} = req.params
  if(!isNaN(parseInt(id!))){
    const products = await ProduitController.findAll(parseInt(id!));
    res.json(products).status(200);
  }else{
      res.status(400).send({"error":"id must be integer."})
  }
});

/**
 * @swagger
 * /stock/produit/alerts/company/{id}:
 *   get:
 *     summary: Liste des produits en alerte (stock épuisé) dans l'entreprise identifiée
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
 *         description: Produits avec stock faible
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Produit'
 */
ProduitRouter.get('/alerts/company/:id', async (req, res) => {
  const {id} = req.params
  if(!isNaN(parseInt(id!))){
    const products = await ProduitController.findEpuisedProducts();
    res.json(products).status(200);
  }else{
      res.status(400).send({"error":"id must be integer."})
  }
});

/**
 * @swagger
 * /stock/produit/id/{id}:
 *   get:
 *     summary: Afficher un produit par son ID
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
 */
ProduitRouter.get("/id/:id", async (req, res) => {
  const {id} = req.params
  if(!isNaN(parseInt(id!))){
    const product = await ProduitController.findById(parseInt(id!));
    if (!product) return res.status(404).json({ error: "Non trouvé" });
    res.json(product).status(200);
  }else{
      res.status(400).send({"error":"id must be integer."})
  }
  
});

/**
 * @swagger
 * /stock/produit/{id}:
 *   patch:
 *     summary: Mettre à jour un produit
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
 *             properties:
 *               nom:
 *                 type: string
 *               numero:
 *                 type: string
 *               prixAchat:
 *                 type: integer
 *               prixVente:
 *                 type: integer
 *               type:
 *                 type: string
 *               quantite:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Produit mis à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Produit'
 *       400:
 *         description: Erreur de validation
 */
ProduitRouter.patch("/:id",authMiddleware,async (req, res) => {

  const {id} = req.params
  const {currentUser} = req
  if(!isNaN(parseInt(id!))){
    try {
      const produit = await ProduitController.update(parseInt(id!), req.body,currentUser!);
      res.json(produit);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }else{
      res.status(400).send({"error":"id must be integer."})
  }
 
});

/**
 * @swagger
 * /stock/produit/sp/{id}:
 *   post:
 *     summary: Ajouter ou modifier le prix de vente du produit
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
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - prix
 *             properties:
 *               prix:
 *                 type: integer
 *                 example: 70000
 *                 description: Prix de vente
 *     responses:
 *       201:
 *         description: Prix de vente ajouté
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Produit'
 *       500:
 *         description: Erreur serveur
 */
ProduitRouter.post('/sp/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { prix } = req.body;
    const {currentUser} = req
    const prod = await ProduitController.addSoldPrice(parseInt(id!), parseInt(prix),currentUser!);
    res.status(201).json(prod);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /stock/produit/{id}:
 *   delete:
 *     summary: Supprimer un produit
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
 *         description: Produit supprimé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Supprimée avec succès"
 *       400:
 *         description: Erreur
 */
ProduitRouter.delete("/:id",authMiddleware,adminOnly, async (req, res) => {
  const {id} = req.params
  const {currentUser} = req
  if(!isNaN(parseInt(id!))){
    try {
      const transaction = await ProduitController.delete(parseInt(id!),currentUser!);
      res.json({ message: "Supprimée avec succès", transaction });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }else{
    res.status(400).send({errorMessage:"Parameter id must be a number."})
  }
});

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
 *           type: integer
 *           example: 75000
 *         prixVente:
 *           type: integer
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
 *         - prixVente
 *         - type
 *         - quantite
 */

export default ProduitRouter;
// backend/routes/stock/entrepot.route.ts
import { Router, type Request, type Response } from "express";
import { authMiddleware } from "../../Middlewares/AuthMiddleware.ts";
import EntrepotController from "../../controller/stock/entrepotController.ts";

const entrepotRouter = Router()

/**
 * @swagger
 * components:
 *   schemas:
 *     Entrepot:
 *       type: object
 *       required:
 *         - id
 *         - ville
 *         - zone
 *         - idEntreprise
 *       properties:
 *         id:
 *           type: integer
 *           description: ID unique de l'entrepôt
 *           example: 1
 *         ville:
 *           type: string
 *           description: Ville où se situe l'entrepôt
 *           example: "Antananarivo"
 *         zone:
 *           type: string
 *           description: Zone/quartier précis de l'entrepôt
 *           example: "Ankorondrano"
 *         idEntreprise:
 *           type: integer
 *           description: ID de l'entreprise propriétaire
 *           example: 5
 *         Stock:
 *           type: array
 *           description: Liste des stocks dans cet entrepôt
 *           items:
 *             $ref: '#/components/schemas/StockWithProduit'
 *     
 *     StockWithProduit:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 10
 *         reference:
 *           type: string
 *           example: "STK-2024-001"
 *         quantite:
 *           type: integer
 *           example: 50
 *         transport:
 *           type: integer
 *           example: 5000
 *         dateDepot:
 *           type: string
 *           format: date-time
 *           example: "2024-01-15T10:30:00Z"
 *         produit:
 *           $ref: '#/components/schemas/ProduitSimple'
 *     
 *     ProduitSimple:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 25
 *         nom:
 *           type: string
 *           example: "Smartphone XYZ"
 *         numero:
 *           type: string
 *           example: "REF-001"
 *         prixVente:
 *           type: integer
 *           example: 250000
 *         type:
 *           type: string
 *           example: "Électronique"
 *         prixAchat:
 *           type: integer
 *           example: 180000
 *         quantite:
 *           type: integer
 *           example: 100
 *     
 *     PostEntrepot:
 *       type: object
 *       required:
 *         - ville
 *         - zone
 *       properties:
 *         ville:
 *           type: string
 *           description: Ville de l'entrepôt
 *           example: "Tamatave"
 *         zone:
 *           type: string
 *           description: Zone de l'entrepôt
 *           example: "Ampasamazava"
 *     
 *     UpdateEntrepot:
 *       type: object
 *       properties:
 *         ville:
 *           type: string
 *           description: Nouvelle ville
 *           example: "Mahajanga"
 *         zone:
 *           type: string
 *           description: Nouvelle zone
 *           example: "Amborovy"
 */

/**
 * @swagger
 * /stock/entrepot:
 *   get:
 *     summary: Lister tous les entrepôts de l'entreprise
 *     tags: [Stock - Entrepôts]
 *     security:
 *       - bearerAuth: []
 *     description: Récupère la liste de tous les entrepôts de l'entreprise connectée avec leurs stocks et produits associés
 *     responses:
 *       200:
 *         description: Liste des entrepôts récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Entrepot'
 *             examples:
 *               success:
 *                 summary: Exemple de réponse
 *                 value: [
 *                   {
 *                     "id": 1,
 *                     "ville": "Antananarivo",
 *                     "zone": "Ankorondrano",
 *                     "idEntreprise": 5,
 *                     "Stock": [
 *                       {
 *                         "id": 10,
 *                         "reference": "STK-001",
 *                         "quantite": 50,
 *                         "transport": 5000,
 *                         "dateDepot": "2024-01-15T10:30:00Z",
 *                         "produit": {
 *                           "id": 25,
 *                           "nom": "Smartphone XYZ",
 *                           "numero": "REF-001",
 *                           "prixVente": 250000,
 *                           "type": "Électronique"
 *                         }
 *                       }
 *                     ]
 *                   }
 *                 ]
 *       401:
 *         description: Non authentifié - Token manquant ou invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Token invalide"
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Erreur interne du serveur"
 */
entrepotRouter.get("/", authMiddleware, async (req: Request, res: Response) => {
    const entrepots = await EntrepotController.list(req.currentUser!);
    res.json(entrepots);
});

/**
 * @swagger
 * /stock/entrepot/list:
 *   get:
 *     summary: Lister tous les entrepôts (alias)
 *     tags: [Stock - Entrepôts]
 *     security:
 *       - bearerAuth: []
 *     description: Alternative à la route principale pour lister les entrepôts
 *     responses:
 *       200:
 *         description: Liste des entrepôts
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Entrepot'
 */
entrepotRouter.get("/list", authMiddleware, async (req: Request, res: Response) => {
    const entrepots = await EntrepotController.list(req.currentUser!);
    res.json(entrepots);
});

/**
 * @swagger
 * /stock/entrepot/add:
 *   post:
 *     summary: Créer un nouvel entrepôt
 *     tags: [Stock - Entrepôts]
 *     security:
 *       - bearerAuth: []
 *     description: Ajoute un nouvel entrepôt pour l'entreprise connectée
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PostEntrepot'
 *           examples:
 *             example-1:
 *               summary: Entrepôt à Antananarivo
 *               value:
 *                 ville: "Antananarivo"
 *                 zone: "Andraharo"
 *             example-2:
 *               summary: Entrepôt à Tamatave
 *               value:
 *                 ville: "Tamatave"
 *                 zone: "Mahavoky"
 *     responses:
 *       200:
 *         description: Entrepôt créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Entrepot'
 *                 message:
 *                   type: string
 *                   example: "Entrepôt créé avec succès"
 *             examples:
 *               success:
 *                 summary: Réponse succès
 *                 value:
 *                   success: true
 *                   data:
 *                     id: 3
 *                     ville: "Antananarivo"
 *                     zone: "Andraharo"
 *                     idEntreprise: 5
 *       400:
 *         description: Données invalides ou entrepôt déjà existant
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
 *                   example: "Un entrepôt existe déjà dans cette ville et zone"
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Token invalide"
 *       500:
 *         description: Erreur serveur
 */
entrepotRouter.post("/add", authMiddleware, async (req: Request, res: Response) => {
    const { ville, zone } = req.body;
    const user = req.currentUser!;
    
    const result = await EntrepotController.add({
        ville,
        zone,
        idEntreprise: user.idEntreprise
    });
    
    if (!result.success) {
        return res.status(400).json({ message: result.message });
    }
    
    res.json({ success: true, data: result.data });
});

/**
 * @swagger
 * /stock/entrepot/{id}:
 *   get:
 *     summary: Obtenir les détails d'un entrepôt spécifique
 *     tags: [Stock - Entrepôts]
 *     security:
 *       - bearerAuth: []
 *     description: Récupère les informations détaillées d'un entrepôt avec tous ses stocks et produits
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'entrepôt à récupérer
 *         example: 1
 *     responses:
 *       200:
 *         description: Détails de l'entrepôt récupérés avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     ville:
 *                       type: string
 *                       example: "Antananarivo"
 *                     zone:
 *                       type: string
 *                       example: "Ankorondrano"
 *                     idEntreprise:
 *                       type: integer
 *                       example: 5
 *                     produits:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/StockWithProduit'
 *             examples:
 *               success:
 *                 summary: Entrepôt avec produits
 *                 value:
 *                   success: true
 *                   data:
 *                     id: 1
 *                     ville: "Antananarivo"
 *                     zone: "Ankorondrano"
 *                     idEntreprise: 5
 *                     produits: [
 *                       {
 *                         "id": 10,
 *                         "reference": "STK-001",
 *                         "quantite": 50,
 *                         "transport": 5000,
 *                         "dateDepot": "2024-01-15T10:30:00Z",
 *                         "produit": {
 *                           "id": 25,
 *                           "nom": "Smartphone XYZ",
 *                           "numero": "REF-001",
 *                           "prixVente": 250000,
 *                           "type": "Électronique",
 *                           "prixAchat": 180000,
 *                           "quantite": 100
 *                         }
 *                       }
 *                     ]
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Entrepôt non trouvé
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
 *                   example: "L'entrepôt demandé est introuvable"
 *       500:
 *         description: Erreur serveur
 */
entrepotRouter.get("/:id", authMiddleware, async (req: Request, res: Response) => {
    const { id } = req.params;
    const result = await EntrepotController.getById(Number(id), req.currentUser!);
    
    if (!result.success) {
        return res.status(404).json({ message: result.message });
    }
    
    res.json(result.data);
});

/**
 * @swagger
 * /stock/entrepot/{id}:
 *   put:
 *     summary: Modifier un entrepôt
 *     tags: [Stock - Entrepôts]
 *     security:
 *       - bearerAuth: []
 *     description: Met à jour les informations d'un entrepôt existant
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'entrepôt à modifier
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateEntrepot'
 *           examples:
 *             update-ville:
 *               summary: Changer la ville
 *               value:
 *                 ville: "Antsirabe"
 *                 zone: "Ankorondrano"
 *     responses:
 *       200:
 *         description: Entrepôt modifié avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Entrepot'
 *                 message:
 *                   type: string
 *                   example: "Entrepôt modifié avec succès"
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Entrepôt non trouvé
 *       500:
 *         description: Erreur serveur
 */
entrepotRouter.put("/:id", authMiddleware, async (req: Request, res: Response) => {
    const { id } = req.params;
    const { zone, ville } = req.body;
    const result = await EntrepotController.update(Number(id), { zone, ville }, req.currentUser!);
    
    if (!result.success) {
        return res.status(404).json({ message: result.message });
    }
    
    res.json({ success: true, data: result.data });
});

/**
 * @swagger
 * /stock/entrepot/{id}:
 *   delete:
 *     summary: Supprimer un entrepôt
 *     tags: [Stock - Entrepôts]
 *     security:
 *       - bearerAuth: []
 *     description: Supprime un entrepôt. L'entrepôt ne doit contenir aucun stock.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'entrepôt à supprimer
 *         example: 1
 *     responses:
 *       200:
 *         description: Entrepôt supprimé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Entrepot'
 *                 message:
 *                   type: string
 *                   example: "Entrepôt supprimé avec succès"
 *       400:
 *         description: Impossible de supprimer - Entrepôt contient des stocks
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
 *                   example: "L'entrepôt contient des stocks, impossible de le supprimer"
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Entrepôt non trouvé
 *       500:
 *         description: Erreur serveur
 */
entrepotRouter.delete("/:id", authMiddleware, async (req: Request, res: Response) => {
    const { id } = req.params;
    const result = await EntrepotController.delete(Number(id), req.currentUser!);
    
    if (!result.success) {
        if (result.message?.includes("contient des stocks")) {
            return res.status(400).json({ message: result.message });
        }
        return res.status(404).json({ message: result.message });
    }
    
    res.json({ success: true, data: result.data });
});

export default entrepotRouter
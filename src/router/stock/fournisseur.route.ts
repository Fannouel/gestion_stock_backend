import { Router, type Request, type Response } from "express";
import { create, deleteFournisseur, list, update } from "../../controller/stock/fournisseur/fournisseurController.ts";
import { authMiddleware } from "../../Middlewares/AuthMiddleware.ts";

const fournisseurRouter = Router()

/**
 * @swagger
 * /stock/fournisseur:
 *   post:
 *     summary: Créer un fournisseur
 *     tags: [Fournisseur]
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
 *               - telephone
 *               - nif
 *               - stat
 *               - email
 *             properties:
 *               nom:
 *                 type: string
 *               telephone:
 *                 type: string
 *               nif:
 *                 type: string
 *               stat:
 *                 type: string
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: Fournisseur créé
 */
fournisseurRouter.post("/",authMiddleware, async (req:Request,res:Response) => {
  try {
    const result = await create(req.body, req.currentUser!);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
});

/**
 * @swagger
 * /stock/fournisseur:
 *   get:
 *     summary: Lister les fournisseurs de l'entreprise
 *     tags: [Fournisseur]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des fournisseurs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 */
fournisseurRouter.get("/",authMiddleware, async (req:Request,res:Response) => {
  try {
    const result = await list(req.currentUser!);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
});

/**
 * @swagger
 * /stock/fournisseur/{id}:
 *   put:
 *     summary: Modifier un fournisseur
 *     tags: [Fournisseur]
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
 *               telephone:
 *                 type: string
 *               nif:
 *                 type: string
 *               stat:
 *                 type: string
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: Fournisseur mis à jour
 */
fournisseurRouter.put("/:id",authMiddleware, async (req:Request,res:Response) => {
  try {
    const result = await update(
      Number(req.params.id),
      req.body,
      req.currentUser!
    );
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

/**
 * @swagger
 * /stock/fournisseur/{id}:
 *   delete:
 *     summary: Supprimer un fournisseur
 *     tags: [Fournisseur]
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
 *         description: Fournisseur supprimé
 */
fournisseurRouter.delete("/:id",authMiddleware, async (req:Request,res:Response) => {
  try {
    const result = await deleteFournisseur(
      Number(req.params.id),
      req.currentUser!
    );
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});


export default fournisseurRouter
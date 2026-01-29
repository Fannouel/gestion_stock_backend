// src/routes/rh/conge.route.ts
import { Router, type Request, type Response } from "express";
import { authAdmin, authMiddleware } from "../../Middlewares/AuthMiddleware.ts";
import CongeController from "../../controller/RH/CongeController.ts";

const congeRouter = Router();

/**
 * @swagger
 * /rh/conge:
 *   get:
 *     summary: Lister tous les congés de l'entreprise
 *     tags: [RH - Congé]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Liste complète des congés
 */
congeRouter.get("/", authAdmin, async (req: Request, res: Response) => {
  const result = await CongeController.getAll(req.currentUser!);
  res.status(200).json(result);
});

/**
 * @swagger
 * /rh/conge/personnel/{idUser}:
 *   get:
 *     summary: Lister tous les congés d'un personnel spécifique + solde restant
 *     tags: [RH - Congé]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: idUser
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détails des congés et solde
 *       404:
 *         description: Employé non trouvé
 */
congeRouter.get("/personnel/:idUser", authMiddleware, async (req: Request, res: Response) => {
  const { idUser } = req.params;
  const result = await CongeController.getCongesByUser(parseInt(idUser!), req.currentUser!);
  res.status(result.success ? 200 : 404).json(result);
});

/**
 * @swagger
 * /rh/conge/solde/{idUser}:
 *   get:
 *     summary: Obtenir le solde de congé simple d'un employé
 *     tags: [RH - Congé]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: idUser
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Solde restant (jours)
 */
congeRouter.get("/solde/:idUser", authMiddleware, async (req: Request, res: Response) => {
  const { idUser } = req.params;
  const result = await CongeController.getSoldeByUser(parseInt(idUser!), req.currentUser!);
  res.status(result.success ? 200 : 404).json(result);
});

/**
 * @swagger
 * /rh/conge/demander:
 *   post:
 *     summary: Demander un congé (SIMPLE, MALADIE ou FERIE)
 *     tags: [RH - Congé]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idUser
 *               - type
 *               - dateDebut
 *               - dateFin
 *             properties:
 *               idUser:
 *                 type: integer
 *               type:
 *                 type: string
 *                 enum: [SIMPLE, MALADIE, FERIE]
 *               dateDebut:
 *                 type: string
 *                 format: date
 *               dateFin:
 *                 type: string
 *                 format: date
 *               motif:
 *                 type: string
 *                 description: Justification (obligatoire pour MALADIE recommandé)
 *     responses:
 *       201:
 *         description: Demande enregistrée
 *       400:
 *         description: Erreur (solde insuffisant, dates invalides...)
 */
congeRouter.post("/demander", authMiddleware, async (req: Request, res: Response) => {
  const result = await CongeController.demanderConge(req.body, req.currentUser!);
  res.status(result.success ? 201 : 400).json(result);
});

/**
 * @swagger
 * /rh/conge/valider/{id}:
 *   patch:
 *     summary: Valider ou refuser un congé (Admin uniquement)
 *     tags: [RH - Congé]
 *     security: [{ bearerAuth: [] }]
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
 *             required: [valide]
 *             properties:
 *               valide:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Congé mis à jour
 */
congeRouter.patch("/valider/:id", authAdmin, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { valide } = req.body;
  const result = await CongeController.validerConge(parseInt(id!), valide, req.currentUser!);
  res.status(result.success ? 200 : 400).json(result);
});

/**
 * @swagger
 * /rh/conge/refuser/{id}:
 *   delete:
 *     summary: Annuler un congé
 *     tags: [RH - Congé]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Congé annulé
 *       400:
 *         description: Impossible d'annuler (déjà validé, etc.)
 */
congeRouter.delete("/refuser/:id", authMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await CongeController.annulerConge(parseInt(id!), req.currentUser!);
  res.status(result.success ? 200 : 400).json(result);
});

export default congeRouter;
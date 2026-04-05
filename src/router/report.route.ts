import { Router, type Request, type Response } from "express";
import { allAdmin, authMiddleware } from "../Middlewares/AuthMiddleware.ts";
import ReportController from "../controller/client/ReportController.ts";
import { requireAbonnement } from "../Middlewares/AbonnementMiddleware.ts";

const reportRouter = Router()

/**
 * @swagger
 * /report/:
 *   get:
 *     summary: Liste les reports des clients
 *     tags: [Report]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Les reports des clients
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Report'
 */
reportRouter.get('/',allAdmin,async(req:Request,res:Response)=>{
    const reports = await ReportController.listReports()
    res.status(200).send(reports)
})

/**
 * @swagger
 * /report/:
 *   post:
 *     summary: Envoyer un report/support (formation, abonnement, signalement)
 *     tags: [Report]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - typeReport
 *               - message
 *             properties:
 *               typeReport:
 *                 type: string
 *                 enum: [FORMATION, ABONNEMENT, SIGNALEMENT]
 *                 example: "FORMATION"
 *               message:
 *                 type: string
 *                 example: "Je voudrais une formation sur la gestion des stocks avancés"
 *     responses:
 *       201:
 *         description: Report créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 report:
 *                   $ref: '#/components/schemas/Report'
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 *       500:
 *         description: Erreur serveur
 */
reportRouter.post('/',authMiddleware,requireAbonnement, async (req: Request, res: Response) => {
  try {
    const result = await ReportController.createReport(req.body, req.currentUser!);
    res.status(201).json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi du report",
      error: error.message,
    });
  }
});

/**
 * @swagger
 * /report/category/{type}:
 *   get:
 *     summary: Liste les reports par catégorie (formation, abonnement, signalement)
 *     tags: [Report]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [formation, abonnement, signalement]
 *         description: Type de report (insensible à la casse)
 *     responses:
 *       200:
 *         description: Liste des reports de la catégorie demandée
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Report'
 *       401:
 *         description: Non authentifié
 *       500:
 *         description: Erreur serveur
 */
reportRouter.get('/category/:type', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { type } = req.params;
    const normalizedType = type!.toLowerCase() as "formation" | "abonnement" | "signalement";

    if (!["formation", "abonnement", "signalement"].includes(normalizedType)) {
      return res.status(400).json({ success: false, message: "Type invalide" });
    }

    const reports = await ReportController.categorizedType(normalizedType, req.currentUser!);

    res.status(200).json({
      success: true,
      data: reports,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération des reports",
      error: error.message,
    });
  }
});

export default reportRouter
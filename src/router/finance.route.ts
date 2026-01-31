// src/routes/financeRouter.ts
import { Router, type Request, type Response } from "express";
import FinanceController from "../controller/finance/FinanceController.ts";
import { authAdmin, authMiddleware } from "../Middlewares/AuthMiddleware.ts";

const financeRouter: Router = Router();

/**
 * @swagger
 * /finance/bilan/hebdo:
 *   get:
 *     summary: Bilan hebdomadaire (semaine en cours vs semaine précédente)
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bilan hebdomadaire avec comparaison
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 current:
 *                   type: object
 *                   properties:
 *                     periode:
 *                       type: string
 *                       example: "10 - 16 nov. 2025"
 *                     chiffreAffaires:
 *                       type: number
 *                     coutVentes:
 *                       type: number
 *                     margeBrute:
 *                       type: number
 *                     margePourcentage:
 *                       type: string
 *                       example: "68.5%"
 *                 previous:
 *                   type: object
 *                   properties:
 *                     periode:
 *                       type: string
 *                     chiffreAffaires:
 *                       type: number
 *                     coutVentes:
 *                       type: number
 *                     margeBrute:
 *                       type: number
 *                     margePourcentage:
 *                       type: string
 *                 variation:
 *                   type: object
 *                   properties:
 *                     ca:
 *                       type: string
 *                       example: "+23.5%"
 *                     cout:
 *                       type: string
 *                     marge:
 *                       type: string
 */
financeRouter.get("/bilan/hebdo", authAdmin, async (req: Request, res: Response) => {
  try {
    const bilan = await FinanceController.getBilanHebdomadaire(req.currentUser!);
    res.status(200).json(bilan);
  } catch (error: any) {
    res.status(500).json({ message: "Erreur lors du calcul du bilan hebdomadaire", error: error.message });
  }
});

/**
 * @swagger
 * /finance/bilan/general:
 *   get:
 *     summary: Bilan Général
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bilan hebdomadaire avec comparaison
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
*                   solde:
*                     type: number
*                   ventes:
*                     type: number
*                   depenses:
*                     type: number
 */
financeRouter.get("/bilan/general", authAdmin, async (req: Request, res: Response) => {
  try {
    const bilan = await FinanceController.getBilanGeneral(req.currentUser!);
    res.status(200).json(bilan);
  } catch (error: any) {
    res.status(500).json({ message: "Erreur lors du calcul du bilan General", error: error.message });
  }
});

/**
 * @swagger
 * /finance/bilan/mensuel:
 *   get:
 *     summary: Bilan mensuel (mois en cours vs mois précédent)
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bilan mensuel avec comparaison
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/BilanResponse'
 */
financeRouter.get("/bilan/mensuel", authAdmin, async (req: Request, res: Response) => {
  try {
    const bilan = await FinanceController.getBilanMensuel(req.currentUser!);
    res.status(200).json(bilan);
  } catch (error: any) {
    res.status(500).json({ message: "Erreur lors du calcul du bilan mensuel", error: error.message });
  }
});

/**
 * @swagger
 * /finance/bilan/annuel:
 *   get:
 *     summary: Bilan annuel (année en cours vs année précédente)
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bilan annuel avec comparaison
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/BilanResponse'
 */
financeRouter.get("/bilan/annuel", authAdmin, async (req: Request, res: Response) => {
  try {
    const bilan = await FinanceController.getBilanAnnuel(req.currentUser!);
    res.status(200).json(bilan);
  } catch (error: any) {
    res.status(500).json({ message: "Erreur lors du calcul du bilan annuel", error: error.message });
  }
});

/**
 * @swagger
 * components:
 *   schemas:
 *     BilanResponse:
 *       type: object
 *       properties:
 *         current:
 *           type: object
 *           properties:
 *             periode:
 *               type: string
 *             chiffreAffaires:
 *               type: number
 *             coutVentes:
 *               type: number
 *             margeBrute:
 *               type: number
 *             margePourcentage:
 *               type: string
 *         previous:
 *           type: object
 *           properties:
 *             periode:
 *               type: string
 *             chiffreAffaires:
 *               type: number
 *             coutVentes:
 *               type: number
 *             margeBrute:
 *               type: number
 *             margePourcentage:
 *               type: string
 *         variation:
 *           type: object
 *           properties:
 *             ca:
 *               type: string
 *             cout:
 *               type: string
 *             marge:
 *               type: string
 */

// Optionnel : garder l'ancienne route pour compatibilité (redirection)
financeRouter.get("/revenus/week", authAdmin, async (req: Request, res: Response) => {
  const bilan = await FinanceController.getBilanHebdomadaire(req.currentUser!);
  res.status(200).json(bilan);
});

/**
 * @swagger
 * /finance/depot:
 *   post:
 *     summary: Dépot de fond
 *     tags: [Finance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - montant
 *             properties:
 *               montant:
 *                 type: number
 *                 example: 100000
 *     responses:
 *       200:
 *         description: Dépot réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Compte'
 */
financeRouter.post('/depot', authAdmin, async (req: Request, res: Response) => {
  const deposit = await FinanceController.deposit(req.body, req.currentUser!);
  res.status(200).json(deposit);
})

/**
 * @swagger
 * /finance/retrait:
 *   post:
 *     summary: Retrait de fond
 *     tags: [Finance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - montant
 *             properties:
 *               montant:
 *                 type: number
 *                 example: 100000
 *     responses:
 *       200:
 *         description: Dépot réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Compte'
 */
financeRouter.post('/retrait', authAdmin, async (req: Request, res: Response) => {
  const retrait = await FinanceController.withdraw(req.body, req.currentUser!);
  res.status(200).json(retrait);
})

/**
 * @swagger
 * /finance/account:
 *   get:
 *     summary: Données du compte
 *     tags: [Finance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - montant
 *             properties:
 *               montant:
 *                 type: number
 *                 example: 100000
 *     responses:
 *       200:
 *         description: Données du compte récupérées
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Compte'
 */
financeRouter.get('/account', authAdmin, async (req: Request, res: Response) => {
  const compte = await FinanceController.accountValue(req.currentUser!);
  res.status(200).json(compte);
})

// NOUVEAU : Compte de résultat
/**
 * @swagger
 * /finance/compte-resultat:
 *   get:
 *     summary: Compte de résultat annuel (année en cours)
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Compte de résultat détaillé avec soldes intermédiaires
 */
financeRouter.get("/compte-resultat", authAdmin, async (req: Request, res: Response) => {
  try {
    const compteResultat = await FinanceController.getCompteResultat(req.currentUser!);
    res.status(200).json(compteResultat);
  } catch (error: any) {
    res.status(500).json({
      message: "Erreur lors du calcul du compte de résultat",
      error: error.message
    });
  }
});

// NOUVEAU : Bilan comptable avec créances clients
/**
 * @swagger
 * /finance/bilan-comptable:
 *   get:
 *     summary: Bilan comptable simplifié (année en cours) avec créances clients (crédit non payé)
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bilan comptable détaillé
 */
financeRouter.get("/bilan-comptable", authAdmin, async (req: Request, res: Response) => {
  try {
    const bilan = await FinanceController.getBilanComptable(req.currentUser!);
    res.status(200).json(bilan);
  } catch (error: any) {
    res.status(500).json({
      message: "Erreur lors du calcul du bilan comptable",
      error: error.message
    });
  }
});

/**
 * @swagger
 * /finance/ca-journalier-mois:
 *   get:
 *     summary: Chiffre d'affaires journalier du mois en cours
 *     description: |
 *       Retourne le CA total du mois en cours + détail jour par jour (y compris les jours à 0 CA),
 *       avec la variation en % par rapport au jour précédent quand disponible.
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistiques CA journalier du mois actuel
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mois:
 *                   type: string
 *                   example: "janvier 2026"
 *                 totalMois:
 *                   type: number
 *                   example: 1250000
 *                 jours:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       jour:
 *                         type: string
 *                         example: "29"
 *                       ca:
 *                         type: number
 *                         example: 88000
 *                       variation:
 *                         type: string
 *                         example: "+12.3%"
 *                         nullable: true
 *       401:
 *         description: Non authentifié ou non admin
 *       500:
 *         description: Erreur serveur
 */
financeRouter.get("/ca-journalier-mois", authAdmin, async (req: Request, res: Response) => {
  try {
    const stats = await FinanceController.getChiffreAffairesJournalierMoisActuel(req.currentUser!);
    res.status(200).json(stats);
  } catch (error: any) {
    console.error("Erreur /ca-journalier-mois:", error);
    res.status(500).json({
      message: "Erreur lors du calcul du CA journalier du mois",
      error: error.message,
    });
  }
});


/**
 * @swagger
 * components:
 *   schemas:
 *     EvolutionSoldeParJour:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: array
 *           description: Liste des soldes de fin de journée, triée chronologiquement (plus ancien → plus récent)
 *           items:
 *             type: object
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2025-12-01"
 *                 description: Date au format yyyy-MM-dd (fin de journée)
 *               solde:
 *                 type: number
 *                 example: 2500000
 *                 description: Solde cumulé à la fin de cette journée (Ar)
 *         soldeActuel:
 *           type: number
 *           example: 2500000
 *           description: Solde actuel du compte (dernier état connu)
 */

/**
 * @swagger
 * /finance/evolution-solde-par-jour:
 *   get:
 *     summary: Évolution du solde du compte entreprise, agrégée par jour
 *     description: |
 *       Retourne l'historique du solde cumulé à la fin de chaque journée, 
 *       du plus ancien au plus récent. Idéal pour afficher une courbe d'évolution 
 *       de trésorerie (line chart).
 *       
 *       - Une seule valeur par jour (solde de fin de journée)
 *       - Inclut le solde actuel en plus du historique
 *       - Authentification requise (admin ou utilisateur de l'entreprise)
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Évolution du solde par jour + solde actuel
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EvolutionSoldeParJour'
 *             example:
 *               success: true
 *               data:
 *                 - date: "2025-11-15"
 *                   solde: 1200000
 *                 - date: "2025-11-20"
 *                   solde: 1800000
 *                 - date: "2025-12-01"
 *                   solde: 2500000
 *               soldeActuel: 2500000
 *       401:
 *         description: Non authentifié ou token invalide
 *       500:
 *         description: Erreur serveur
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
 *                   example: "Erreur lors de la récupération de l'évolution du solde"
 *                 error:
 *                   type: string
 *                   example: "Compte de l'entreprise introuvable"
 */
financeRouter.get('/evolution-solde-par-jour', authMiddleware, async (req: Request, res: Response) => {
  try {
    const currentUser = req.currentUser!;

    const evolution = await FinanceController.getEvolutionSoldeParJour(currentUser);

    res.status(200).json({
      success: true,
      data: evolution
    });
  } catch (error: any) {
    console.error("Erreur évolution solde:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération de l'évolution du solde",
      error: error.message
    });
  }
});

export default financeRouter;
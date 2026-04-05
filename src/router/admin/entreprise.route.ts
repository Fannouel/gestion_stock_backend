// src/router/admin/entreprise.routes.ts
import { Router, type Request, type Response, type NextFunction } from "express";
import EntrepriseController from "../../controller/admin/EntrepriseController.ts";
import { supAdmin, authAdmin, superAdmin, allAdmin } from "../../Middlewares/AuthMiddleware.ts";
import { authAdminMiddleware } from "../../Middlewares/AuthAdminMiddleware.ts";

const EntrepriseRouter = Router();

// Middleware de validation d'ID
const validateId = (req: Request, res: Response, next: NextFunction) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "L'ID doit être un entier positif valide"
    });
  }
  (req as any).entrepriseId = id;
  next();
};

/**
 * @swagger
 * tags:
 *   - name: Admin - Entreprises
 *     description: Gestion des entreprises (SuperAdmin & Admin)
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Entreprise:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 3
 *         nom:
 *           type: string
 *           example: "Boulangerie Dupont"
 *         email:
 *           type: string
 *           format: email
 *           example: "contact@dupont.sn"
 *         activite:
 *           type: string
 *           example: "Commerce alimentaire"
 *         ref:
 *           type: string
 *           example: "ENT-2025-001"
 *         idCompte:
 *           type: integer
 *           example: 5
 *
 *     PostEntreprise:
 *       type: object
 *       required:
 *         - nom
 *         - email
 *         - activite
 *         - ref
 *       properties:
 *         nom:
 *           type: string
 *           example: "Boulangerie Dupont"
 *         email:
 *           type: string
 *           format: email
 *           example: "contact@dupont.sn"
 *         activite:
 *           type: string
 *           example: "Commerce alimentaire"
 *         ref:
 *           type: string
 *           example: "ENT-2025-001"
 *
 *     ApiResponse:
 *       type: object
 *       required: [success]
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           type: object
 *           nullable: true
 *         message:
 *           type: string
 *           nullable: true
 *       examples:
 *         success:
 *           summary: Succès
 *           value:
 *             success: true
 *             data:
 *               id: 3
 *               nom: "Boulangerie Dupont"
 *               email: "contact@dupont.sn"
 *               activite: "Commerce alimentaire"
 *               ref: "ENT-2025-001"
 *         error:
 *           summary: Erreur
 *           value:
 *             success: false
 *             message: "Email déjà existant."
 */

/**
 * @swagger
 * /admin/entreprise:
 *   post:
 *     summary: Créer une nouvelle entreprise (SuperAdmin uniquement)
 *     description: Crée une entreprise + son compte de trésorerie (montant = 0)
 *     tags: [Admin - Entreprises]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PostEntreprise'
 *     responses:
 *       201:
 *         description: Entreprise créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Email déjà utilisé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
EntrepriseRouter.post("/",authAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const result = await EntrepriseController.add(req.body);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /admin/entreprise:
 *   get:
 *     summary: Lister toutes les entreprises
 *     tags: [Admin - Entreprises]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste complète des entreprises
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Entreprise'
 */
EntrepriseRouter.get("/", authAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const entreprises = await EntrepriseController.list();
    res.json(entreprises);
  } catch (err: any) {
    res.status(500).json({ success: false, message: "Erreur lors du listage des entreprises" });
  }
});

/**
 * @swagger
 * /admin/entreprise/{id}:
 *   put:
 *     summary: Mettre à jour une entreprise (Admin)
 *     tags: [Admin - Entreprises]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'entreprise
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PostEntreprise'
 *     responses:
 *       200:
 *         description: Entreprise mise à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: ID invalide ou entreprise introuvable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
EntrepriseRouter.put("/:id", authAdminMiddleware, validateId, async (req: Request, res: Response) => {
  try {
    const result = await EntrepriseController.modify((req as any).entrepriseId, req.body, req.currentUser!);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /admin/entreprise/{id}:
 *   get:
 *     summary: Afficher une entreprise par son ID (Admin)
 *     tags: [Admin - Entreprises]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'entreprise
 *     responses:
 *       200:
 *         description: Entreprise listé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Entreprise'
 *       400:
 *         description: ID invalide ou entreprise introuvable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
EntrepriseRouter.get("/:id", authAdminMiddleware, validateId, async (req: Request, res: Response) => {
  try {
    const {id} = req.params
    if(!Number(id)){
      res.status(400).json({success:false,message:"Identifiant invalide"})
    }
    const result = await EntrepriseController.getById(Number(id),req.currentUser!);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /admin/entreprise/mailer:
 *   post:
 *     summary: Configurer le mailer de l'entreprise (SMTP)
 *     description: Stocke les identifiants du compte mail (chiffrés via JWT)
 *     tags: [Admin - Entreprises]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "noreply@entreprise.sn"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "MonSuperMotDePasse123!"
 *     responses:
 *       201:
 *         description: Mailer configuré avec succès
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
 *                     email:
 *                       type: string
 *                     entreprise:
 *                       type: object
 *                       properties:
 *                         nom: { type: string }
 *                         activite: { type: string }
 *                         ref: { type: string }
 *       400:
 *         description: Aucune entreprise associée à cet email
 */
EntrepriseRouter.post("/mailer", authAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const result = await EntrepriseController.configMailer(req.body, req.currentUser!);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

export default EntrepriseRouter;
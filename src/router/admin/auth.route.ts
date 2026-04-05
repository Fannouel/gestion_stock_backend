import { Router, type Request, type Response } from "express";
import { login, logout, register } from "../../controller/admin/AdminController.ts";
import { authAdminMiddleware } from "../../Middlewares/AuthAdminMiddleware.ts";

const authAdminRouter = Router()

/**
 * @swagger
 * tags:
 *   - name: Admin Smart
 *     description: Authentification, inscription
 */

/**
 * @swagger
 * /admin/auth/login:
 *   post:
 *     summary: Connexion utilisateur
 *     tags: [Admin Smart]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       401:
 *         description: Identifiants invalides
 *       500:
 *         description: Erreur serveur
 */
authAdminRouter.post("/login", async (req: Request, res: Response) => {
  try {
    const result = await login(req.body)
    res.status(result.success ? 200 : 401).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /admin/auth/logout:
 *   get:
 *     summary: Déconnexion de l'utilisateur
 *     tags: [Admin Smart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Déconnexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       401:
 *         description: Non authentifié
 */
authAdminRouter.get("/logout", authAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const result = await logout(req.currentAdmin!);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /admin/auth/register:
 *   post:
 *     summary: Inscription d'un nouvel utilisateur
 *     tags: [Admin Smart]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nom
 *               - email
 *               - mdp
 *             properties:
 *               nom:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               mdp:
 *                 type: string
 *                 minLength: 6
 *     responses:
 *       201:
 *         description: Compte créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Données invalides ou email déjà utilisé
 *       500:
 *         description: Erreur serveur
 */
authAdminRouter.post("/register", async (req: Request, res: Response) => {
  try {
    const result = await register(req.body);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err: any) {
    console.error("[Register Error]", err);
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

export default authAdminRouter
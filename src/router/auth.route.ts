// src/router/auth.routes.ts
import { Router, type Request, type Response } from "express";
import AuthController from "../controller/Auth/AuthController.ts";
import { authAdmin, authMiddleware } from "../Middlewares/AuthMiddleware.ts";
import multer from "multer";
import multerS3 from "multer-s3";
import minioClient from "../utils/upload/minioClient.ts";
import { garanteeUsersSubscriptionAcceptedNumber } from "../Middlewares/AbonnementMiddleware.ts";

const authRouter = Router();

// ────────────────────────────────────────────────
// Configuration Multer + MinIO pour l'upload avatar
// ────────────────────────────────────────────────
const uploadAvatar = multer({
  storage: multerS3({
    s3: minioClient,
    bucket: "avatar",
    acl: "public-read",
    contentType: multerS3.AUTO_CONTENT_TYPE,
    metadata: (req: Request, file: Express.Multer.File, cb: Function) => {
      cb(null, { fieldName: file.fieldname });
    },
    key: (req: Request, file: Express.Multer.File, cb: Function) => {
      const ext = file.originalname.split(".").pop() || "jpg";
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`;
      cb(null, uniqueName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MiB
  fileFilter: (req, file: Express.Multer.File, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    if (allowed.test(file.mimetype) && allowed.test(file.originalname.toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error("Format d'image non autorisé (JPEG, PNG, WebP uniquement)"));
    }
  },
});

// ────────────────────────────────────────────────
// SWAGGER : Tags globaux
// ────────────────────────────────────────────────
/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Authentification, inscription, gestion de session et upload de photo de profil
 */

// ────────────────────────────────────────────────
// SWAGGER : Schémas réutilisables
// ────────────────────────────────────────────────
/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         nom:
 *           type: string
 *         email:
 *           type: string
 *         role:
 *           type: string
 *           enum: [ADMIN, USER]
 *         profession:
 *           type: object
 *           properties:
 *             poste:
 *               type: string
 *         entreprise:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             nom:
 *               type: string
 *
 *     LoginResponse:
 *       type: object
 *       required: [success]
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           type: object
 *           properties:
 *             token:
 *               type: string
 *             user:
 *               $ref: '#/components/schemas/User'
 *         message:
 *           type: string
 *           nullable: true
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
 *
 *     AvatarUploadResponse:
 *       type: object
 *       required: [success]
 *       properties:
 *         success:
 *           type: boolean
 *         avatarUrl:
 *           type: string
 *           nullable: true
 *         message:
 *           type: string
 *           nullable: true
 */

// ────────────────────────────────────────────────
// Upload avatar (protégé ADMIN)
// ────────────────────────────────────────────────
/**
 * @swagger
 * /auth/upload-avatar:
 *   post:
 *     summary: Uploader une photo de profil (avatar)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     consumes:
 *       - multipart/form-data
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [avatar]
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *                 description: Image (max 5MB - jpeg, jpg, png, webp)
 *     responses:
 *       200:
 *         description: Upload réussi
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AvatarUploadResponse'
 *       400:
 *         description: Erreur de validation (pas de fichier, format invalide, trop gros...)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AvatarUploadResponse'
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Accès interdit (pas ADMIN)
 *       500:
 *         description: Erreur serveur
 */
authRouter.post(
  "/upload-avatar",
  authAdmin,
  uploadAvatar.single("avatar"),
  (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Aucun fichier envoyé",
        });
      }

      // À adapter selon ton setup MinIO (utilise idéalement une variable d'env)
      const baseUrl = process.env.MINIO_PUBLIC_URL || "http://127.0.0.1:9000";
      const avatarUrl = `${baseUrl}/avatar/${(req.file as any).key}`;

      return res.json({
        success: true,
        avatarUrl,
        message: "Photo de profil mise à jour avec succès",
      });
    } catch (err: any) {
      console.error("[Upload Avatar Error]", err);
      return res.status(400).json({
        success: false,
        message: err.message || "Échec de l'upload",
      });
    }
  }
);

// ────────────────────────────────────────────────
// Login
// ────────────────────────────────────────────────
/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Connexion utilisateur
 *     tags: [Auth]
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
authRouter.post("/login", async (req: Request, res: Response) => {
  try {
    const result = await AuthController.login(req.body, req);
    res.status(result.success ? 200 : 401).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

// ────────────────────────────────────────────────
// Register
// ────────────────────────────────────────────────
/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Inscription d'un nouvel utilisateur
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nom
 *               - email
 *               - password
 *               - idProfession
 *               - cin
 *               - sexe
 *               - situation
 *               - dateEmbauche
 *             properties:
 *               nom:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 6
 *               idProfession:
 *                 type: integer
 *               role:
 *                 type: string
 *                 enum: [ADMIN, USER, SUPERADMIN]
 *               sexe:
 *                 type: string
 *                 enum: [HOMME, FEMME]
 *               situation:
 *                 type: string
 *                 enum: [CELIBATAIRE, MARIE]
 *               dateEmbauche:
 *                 type: string
 *                 example: "2023-06-15"
 *               enfants:
 *                 type: integer
 *                 minimum: 0
 *               cin:
 *                 type: string
 *                 minLength: 12
 *               cnapsbool:
 *                 type: boolean
 *               numCnaps:
 *                 type: string
 *               montantPersonnel:
 *                 type: integer
 *               montantEntreprise:
 *                 type: integer
 *               irsabool:
 *                 type: boolean
 *               montantIrsa:
 *                 type: integer
 *               salaire:
 *                 type: integer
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
authRouter.post("/register",garanteeUsersSubscriptionAcceptedNumber, async (req: Request, res: Response) => {
  try {
    const result = await AuthController.register(req.body);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err: any) {
    console.error("[Register Error]", err);
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

// ────────────────────────────────────────────────
// Logout
// ────────────────────────────────────────────────
/**
 * @swagger
 * /auth/logout:
 *   get:
 *     summary: Déconnexion de l'utilisateur
 *     tags: [Auth]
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
authRouter.get("/logout", authMiddleware, async (req: Request, res: Response) => {
  try {
    const result = await AuthController.logout(req.currentUser!);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

// ────────────────────────────────────────────────
// Forgot Password
// ────────────────────────────────────────────────
/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Demander un lien / code de réinitialisation
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Demande traitée (email envoyé si compte existe)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
authRouter.post("/forgot-password", async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email requis" });
    }
    const result = await AuthController.forgotPassword(email);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

// ────────────────────────────────────────────────
// Reset Password
// ────────────────────────────────────────────────
/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Réinitialiser le mot de passe avec code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, newPassword]
 *             properties:
 *               code:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 minLength: 6
 *     responses:
 *       200:
 *         description: Mot de passe modifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Code invalide ou expiré
 */
authRouter.post("/reset-password", async (req: Request, res: Response) => {
  try {
    const result = await AuthController.resetPassword(req.body);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || "Échec de la réinitialisation" });
  }
});

// ────────────────────────────────────────────────
// Verify Token
// ────────────────────────────────────────────────
/**
 * @swagger
 * /auth/verify-token:
 *   post:
 *     summary: Vérifier et éventuellement renouveler un token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token]
 *             properties:
 *               token:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token valide (ou nouveau token)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 token:
 *                   type: string
 *                 message:
 *                   type: string
 *       400:
 *         description: Token invalide ou expiré
 */
authRouter.post("/verify-token", async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: "Token requis" });
    }
    const verifiedToken = await AuthController.verifyToken(token);
    res.status(200).json({
      success: true,
      token: verifiedToken,
      message: "Token valide",
    });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      message: err.message || "Token invalide ou expiré",
    });
  }
});

export default authRouter;
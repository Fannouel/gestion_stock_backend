// src/router/auth.routes.ts
import { Router, type Request, type Response } from "express";
import AuthController from "../controller/Auth/AuthController.ts";
import { authAdmin, authMiddleware } from "../Middlewares/AuthMiddleware.ts";
import multer from "multer";
import multerS3 from "multer-s3";
import minioClient from "../utils/upload/minioClient.ts";

const authRouter = Router();

const uploadAvatar = multer({
  storage: multerS3({
    s3: minioClient,
    bucket: "avatar",
    acl: "public-read",
    contentType: multerS3.AUTO_CONTENT_TYPE,
    metadata: (req: Request, file:Express.Multer.File, cb: Function) => {
      cb(null, { fieldName: file.fieldname });
    },
    key: (req: Request, file:Express.Multer.File, cb: Function) => {
      const ext = file.originalname.split(".").pop();
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`;
      cb(null, uniqueName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file:Express.Multer.File, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    if (allowed.test(file.mimetype) && allowed.test(file.originalname.toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error("Format d'image non autorisé (JPEG, PNG, WebP uniquement)"));
    }
  },
});

/**
 * @swagger
 * /auth/upload-avatar:
 *   post:
 *     summary: Uploader une photo de profil
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Upload réussi
 */
authRouter.post("/upload-avatar",authAdmin,uploadAvatar.single("avatar"), (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Aucun fichier envoyé" });
    }

    // L'URL publique de l'image
    const avatarUrl = `http://127.0.0.1:9000/avatar/${(req.file as any).key}`;

    res.json({ success: true, avatarUrl });
  } catch (err: any) {
    console.error("Erreur upload :", err);
    res.status(400).json({ success: false, message: err.message || "Erreur upload" });
  }
});

// ... le reste de ton fichier auth.route.ts inchangé (swagger, autres routes, etc.)
/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Authentification et gestion de compte
 */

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
 *           enum: [ADMIN, USER, SUPERADMIN]
 *         profession:
 *           type: object
 *           properties:
 *             poste:
 *               type: string
 *             entreprise:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                 nom:
 *                   type: string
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
 *       examples:
 *         success:
 *           summary: Connexion réussie
 *           value:
 *             success: true
 *             data:
 *               token: "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
 *               user:
 *                 id: 1
 *                 nom: "Jean Dupont"
 *                 email: "jean@entreprise.com"
 *                 role: "ADMIN"
 *                 profession:
 *                   poste: "Gérant"
 *                   entreprise:
 *                     id: 1
 *                     nom: "Ma Boutique SARL"
 *         error:
 *           summary: Échec de connexion
 *           value:
 *             success: false
 *             message: "Adresse email incorrect ou inexistant."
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
 */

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
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "jean@entreprise.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "monMotDePasse123"
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       401:
 *         description: Identifiants incorrects
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 */
authRouter.post("/login", async (req: Request, res: Response) => {
  try {
    const result = await AuthController.login(req.body, req);
    res.status(result.success ? 200 : 401).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Créer un nouvel utilisateur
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
 *               - enfants
 *               - cnapsbool
 *               - numCnaps
 *               - montantPersonnel
 *               - montantEntreprise
 *               - irsabool
 *               - montantIrsa
 *             properties:
 *               nom:
 *                 type: string
 *                 example: "Marie Curie"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "marie@entreprise.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 6
 *               idProfession:
 *                 type: integer
 *                 example: 2
 *               role:
 *                 type: string
 *                 enum: [ADMIN, USER, SUPERADMIN]
 *                 example: "USER"
 *               situation:
 *                 type: string
 *                 enum: [CELIBATAIRE, MARIE]
 *                 example: "CELIBATAIRE"
 *               sexe:
 *                 type: string
 *                 enum: [HOMME, FEMME]
 *                 example: "HOMME"
 *               dateEmbauche:
 *                 type: string
 *                 example: "01/01/2021"
 *               enfants:
 *                 type: integer
 *                 example: 1
 *               cin:
 *                 type: string
 *                 example: "111111111111"
 *                 minLength: 12
 *               cnapsbool:
 *                 type: boolean
 *                 example: true
 *               numCnaps:
 *                 type: string
 *                 example: "C12345678910"
 *                 minLength: 12
 *               montantPersonnel:
 *                 type: integer
 *                 example: 10000
 *               montantEntreprise:
 *                 type: integer
 *                 example: 15000
 *               irsabool:
 *                 type: boolean
 *                 example: true
 *               montantIrsa:
 *                 type: integer
 *                 example: 15000
 *     responses:
 *       201:
 *         description: Utilisateur créé avec succès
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
authRouter.post("/register", async (req: Request, res: Response) => {
  console.log(req.body)
  try {
    // const {nom,email,password,idProfession,role,sexe,cin,dateEmbauche,situation,cnapsbool,enfants,numCnaps} = req.body
    const result = await AuthController.register(req.body);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err: any) {
    console.log(err)
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /auth/logout:
 *   get:
 *     summary: Déconnexion (invalidation du token)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Déconnexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Déconnexion réussie"
 */
authRouter.get("/logout", authMiddleware, async (req: Request, res: Response) => {
  try {
    const result = await AuthController.logout(req.currentUser!);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Demander un lien de réinitialisation de mot de passe
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "jean@entreprise.com"
 *     responses:
 *       200:
 *         description: E-mail envoyé (si l'adresse existe)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Si l'adresse existe, un e-mail a été envoyé."
 */
authRouter.post("/forgot-password", async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "L'email est requis" });
    }
    const result = await AuthController.forgotPassword(email, req.currentUser || { userId: 0 } as any);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Erreur serveur" });
  }
});

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Réinitialiser le mot de passe avec un code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - newPassword
 *             properties:
 *               code:
 *                 type: string
 *                 description: Code reçu par e-mail
 *                 example: "a1b2c3d4e5f6g7"
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 minLength: 6
 *                 example: "nouveauMotDePasse123"
 *     responses:
 *       200:
 *         description: Mot de passe réinitialisé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Mot de passe réinitialisé avec succès !"
 *       400:
 *         description: Code invalide, expiré ou déjà utilisé
 */
authRouter.post("/reset-password", async (req: Request, res: Response) => {
  try {
    const result = await AuthController.resetPassword(req.body, req.currentUser || { userId: 0 } as any);
    res.status(200).json({ success: true, message: result.message });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /auth/verify-token:
 *   post:
 *     summary: Verifier et renouveler le token si expiré
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 description: Token JWT
 *                 example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *     responses:
 *       200:
 *         description: Token vérifié ou renouvelé
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."  # Le token
 *       400:
 *         description: Token invalide ou expiré
 */
authRouter.post('/verify-token', async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    const verifiedToken = await AuthController.verifyToken(token);
    res.status(200).send(verifiedToken);
  } catch (error:any) {
    console.log(error);
    res.status(400).send({
      success: false,
      errorMessage: error.message
    });
  }
});

export default authRouter;
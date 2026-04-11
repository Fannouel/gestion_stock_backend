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
 *     description: |
 *       Authentification, gestion de session, réinitialisation de mot de passe
 *       et upload de photo de profil.
 *
 *       Toutes les routes protégées nécessitent un token JWT passé dans le header :
 *       `Authorization: Bearer <token>`
 */

// ────────────────────────────────────────────────
// SWAGGER : Sécurité globale
// ────────────────────────────────────────────────
/**
 * @swagger
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *       description: Token JWT obtenu via `POST /auth/login`
 */

// ────────────────────────────────────────────────
// SWAGGER : Schémas réutilisables
// ────────────────────────────────────────────────
/**
 * @swagger
 * components:
 *   schemas:
 *
 *     # ─── Entités de base ───────────────────────
 *
 *     Profession:
 *       type: object
 *       description: Poste / fonction de l'utilisateur dans l'entreprise
 *       properties:
 *         id:
 *           type: integer
 *           example: 3
 *         poste:
 *           type: string
 *           example: "Directeur Général"
 *         reference:
 *           type: string
 *           example: "PROF-0003"
 *
 *     Entreprise:
 *       type: object
 *       description: Entreprise à laquelle appartient l'utilisateur
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         nom:
 *           type: string
 *           example: "Acme SARL"
 *         email:
 *           type: string
 *           format: email
 *           example: "contact@acme.mg"
 *         ref:
 *           type: string
 *           example: "ENT-20240101-0001"
 *         activite:
 *           type: string
 *           example: "Commerce général"
 *         abonnementActif:
 *           type: boolean
 *           example: true
 *
 *     User:
 *       type: object
 *       description: Profil complet d'un utilisateur authentifié
 *       properties:
 *         id:
 *           type: integer
 *           example: 42
 *         nom:
 *           type: string
 *           example: "Jean Rakoto"
 *         email:
 *           type: string
 *           format: email
 *           example: "jean.rakoto@acme.mg"
 *         matricule:
 *           type: string
 *           example: "MAT-00042"
 *         role:
 *           type: string
 *           enum: [ADMIN, USER]
 *           example: "ADMIN"
 *         sexe:
 *           type: string
 *           enum: [HOMME, FEMME]
 *           example: "HOMME"
 *         situation:
 *           type: string
 *           enum: [MARIE, CELIBATAIRE]
 *           example: "MARIE"
 *         enfants:
 *           type: integer
 *           example: 2
 *         avatar:
 *           type: string
 *           format: uri
 *           example: "https://minio.acme.mg/avatar/1700000000-123456789.webp"
 *           nullable: true
 *         actif:
 *           type: boolean
 *           example: true
 *         boolcnaps:
 *           type: boolean
 *           example: true
 *         irsabool:
 *           type: boolean
 *           example: false
 *         salaire:
 *           type: number
 *           format: float
 *           example: 800000
 *           nullable: true
 *         dateEmbauche:
 *           type: string
 *           format: date-time
 *           example: "2023-06-15T00:00:00.000Z"
 *           nullable: true
 *         infoPersoEnable:
 *           type: boolean
 *           example: false
 *         profession:
 *           $ref: '#/components/schemas/Profession'
 *           nullable: true
 *         entreprise:
 *           $ref: '#/components/schemas/Entreprise'
 *           nullable: true
 *
 *     # ─── Réponses génériques ───────────────────
 *
 *     ApiResponse:
 *       type: object
 *       description: Réponse standard pour les opérations sans données retournées
 *       required: [success]
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           nullable: true
 *         message:
 *           type: string
 *           nullable: true
 *           example: "Opération réussie"
 *
 *     ErrorResponse:
 *       type: object
 *       description: Réponse en cas d'erreur
 *       required: [success, message]
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *           example: "Identifiants invalides"
 *
 *     # ─── Réponses spécifiques ──────────────────
 *
 *     LoginResponse:
 *       type: object
 *       description: Réponse retournée après une connexion réussie
 *       required: [success, data]
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           required: [token, user]
 *           properties:
 *             token:
 *               type: string
 *               description: JWT à inclure dans les requêtes suivantes (Bearer)
 *               example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *             user:
 *               $ref: '#/components/schemas/User'
 *         message:
 *           type: string
 *           nullable: true
 *           example: "Connexion réussie"
 *
 *     AvatarUploadResponse:
 *       type: object
 *       description: Réponse après upload d'un avatar
 *       required: [success]
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         avatarUrl:
 *           type: string
 *           format: uri
 *           description: URL publique de l'avatar uploadé sur MinIO
 *           example: "https://minio.acme.mg/avatar/1700000000-123456789.webp"
 *           nullable: true
 *         message:
 *           type: string
 *           nullable: true
 *           example: "Photo de profil mise à jour avec succès"
 *
 *     VerifyTokenResponse:
 *       type: object
 *       description: Réponse à la vérification / renouvellement d'un token
 *       required: [success]
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         token:
 *           type: string
 *           description: Token valide (identique ou renouvelé si proche expiration)
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *           nullable: true
 *         message:
 *           type: string
 *           nullable: true
 *           example: "Token valide"
 *
 *     # ─── Corps de requêtes ─────────────────────
 *
 *     LoginBody:
 *       type: object
 *       required: [email, password]
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: "jean.rakoto@acme.mg"
 *         password:
 *           type: string
 *           format: password
 *           minLength: 6
 *           example: "MonMotDePasse123"
 *
 *     RegisterBody:
 *       type: object
 *       required:
 *         - nom
 *         - email
 *         - password
 *         - idProfession
 *         - cin
 *         - sexe
 *         - situation
 *         - dateEmbauche
 *         - infoperso
 *       properties:
 *         nom:
 *           type: string
 *           example: "Marie Rasoa"
 *         email:
 *           type: string
 *           format: email
 *           example: "marie.rasoa@acme.mg"
 *         password:
 *           type: string
 *           format: password
 *           minLength: 6
 *           example: "MotDePasse456"
 *         infoperso:
 *           type: boolean
 *           default: true
 *           description: Valider l'envoi des informations personnelles
 *           example: true
 *         idProfession:
 *           type: integer
 *           description: ID de la profession existante dans l'entreprise
 *           example: 3
 *         role:
 *           type: string
 *           enum: [ADMIN, USER]
 *           default: USER
 *           example: "USER"
 *         sexe:
 *           type: string
 *           enum: [HOMME, FEMME]
 *           example: "FEMME"
 *         situation:
 *           type: string
 *           enum: [CELIBATAIRE, MARIE]
 *           example: "CELIBATAIRE"
 *         dateEmbauche:
 *           type: string
 *           format: date
 *           example: "2024-01-15"
 *         enfants:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *           example: 0
 *         cin:
 *           type: string
 *           minLength: 12
 *           example: "101 234 567 890"
 *         salaire:
 *           type: number
 *           format: float
 *           description: Salaire mensuel en Ariary
 *           example: 600000
 *         cnapsbool:
 *           type: boolean
 *           default: false
 *           description: Activer l'affiliation CNAPS
 *           example: true
 *         numCnaps:
 *           type: string
 *           description: Numéro CNAPS (requis si cnapsbool = true)
 *           example: "CNP-00123456"
 *         montantPersonnel:
 *           type: integer
 *           description: Cotisation CNAPS part employé (Ariary)
 *           example: 15000
 *         montantEntreprise:
 *           type: integer
 *           description: Cotisation CNAPS part employeur (Ariary)
 *           example: 30000
 *         irsabool:
 *           type: boolean
 *           default: false
 *           description: Activer le calcul IRSA
 *           example: false
 *         montantIrsa:
 *           type: integer
 *           description: Montant IRSA mensuel (Ariary, requis si irsabool = true)
 *           example: 20000
 *
 *     ForgotPasswordBody:
 *       type: object
 *       required: [email]
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: "jean.rakoto@acme.mg"
 *
 *     ResetPasswordBody:
 *       type: object
 *       required: [code, newPassword]
 *       properties:
 *         code:
 *           type: string
 *           description: Code de réinitialisation reçu par email (usage unique)
 *           example: "a1b2c3d4e5f6"
 *         newPassword:
 *           type: string
 *           format: password
 *           minLength: 6
 *           example: "NouveauMotDePasse789"
 *
 *     VerifyTokenBody:
 *       type: object
 *       required: [token]
 *       properties:
 *         token:
 *           type: string
 *           description: Token JWT à vérifier
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 */

// ────────────────────────────────────────────────
// Upload avatar (protégé ADMIN)
// ────────────────────────────────────────────────
/**
 * @swagger
 * /auth/upload-avatar:
 *   post:
 *     summary: Uploader une photo de profil (avatar)
 *     description: |
 *       Permet à un administrateur de mettre à jour sa photo de profil.
 *       Le fichier est stocké sur MinIO et l'URL publique est retournée.
 *
 *       **Contraintes :**
 *       - Formats acceptés : JPEG, JPG, PNG, WebP
 *       - Taille maximale : 5 Mo
 *       - Réservé aux comptes avec le rôle `ADMIN`
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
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
 *                 description: Fichier image (JPEG, PNG ou WebP, max 5 Mo)
 *     responses:
 *       200:
 *         description: Avatar uploadé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AvatarUploadResponse'
 *             example:
 *               success: true
 *               avatarUrl: "https://minio.acme.mg/avatar/1700000000-123456789.webp"
 *               message: "Photo de profil mise à jour avec succès"
 *       400:
 *         description: Fichier manquant, format non supporté ou taille dépassée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AvatarUploadResponse'
 *             examples:
 *               aucun_fichier:
 *                 summary: Aucun fichier envoyé
 *                 value:
 *                   success: false
 *                   message: "Aucun fichier envoyé"
 *               format_invalide:
 *                 summary: Format non autorisé
 *                 value:
 *                   success: false
 *                   message: "Format d'image non autorisé (JPEG, PNG, WebP uniquement)"
 *       401:
 *         description: Token absent ou invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: "Non authentifié"
 *       403:
 *         description: Accès refusé — rôle ADMIN requis
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: "Accès interdit"
 *       500:
 *         description: Erreur interne du serveur ou échec MinIO
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *     description: |
 *       Authentifie un utilisateur avec son email et son mot de passe.
 *       Retourne un token JWT à utiliser dans les requêtes suivantes ainsi
 *       que le profil complet de l'utilisateur.
 *
 *       La session est enregistrée dans la table `Authentications`
 *       (IP, user-agent, timestamp).
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginBody'
 *           example:
 *             email: "jean.rakoto@acme.mg"
 *             password: "MonMotDePasse123"
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *             example:
 *               success: true
 *               data:
 *                 token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 user:
 *                   id: 42
 *                   nom: "Jean Rakoto"
 *                   email: "jean.rakoto@acme.mg"
 *                   matricule: "MAT-00042"
 *                   role: "ADMIN"
 *                   actif: true
 *                   profession:
 *                     poste: "Directeur Général"
 *                   entreprise:
 *                     id: 1
 *                     nom: "Acme SARL"
 *               message: "Connexion réussie"
 *       401:
 *         description: Email ou mot de passe incorrect, ou compte désactivé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: "Identifiants invalides"
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
authRouter.post("/login", async (req: Request, res: Response) => {
  try {
    console.log(req.body)
    const {email,password} = req.body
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
 *     summary: Créer un nouvel utilisateur dans l'entreprise
 *     description: |
 *       Crée un compte utilisateur rattaché à l'entreprise de l'administrateur connecté.
 *
 *       **Prérequis :**
 *       - L'abonnement de l'entreprise doit être actif et le quota d'utilisateurs
 *         ne doit pas être atteint (vérifié par le middleware `garanteeUsersSubscriptionAcceptedNumber`).
 *       - La profession référencée (`idProfession`) doit appartenir à la même entreprise.
 *
 *       **Options fiscales (Madagascar) :**
 *       - Si `cnapsbool = true`, les champs `numCnaps`, `montantPersonnel` et
 *         `montantEntreprise` sont requis.
 *       - Si `irsabool = true`, le champ `montantIrsa` est requis.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterBody'
 *     responses:
 *       201:
 *         description: Utilisateur créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *             example:
 *               success: true
 *               message: "Utilisateur créé avec succès"
 *       400:
 *         description: Données invalides ou email/matricule déjà utilisé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               email_existant:
 *                 summary: Email déjà utilisé
 *                 value:
 *                   success: false
 *                   message: "Cet email est déjà utilisé"
 *               quota_atteint:
 *                 summary: Quota d'utilisateurs atteint
 *                 value:
 *                   success: false
 *                   message: "Le nombre maximum d'utilisateurs autorisés par votre abonnement est atteint"
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
authRouter.post("/register",authMiddleware, garanteeUsersSubscriptionAcceptedNumber, async (req: Request, res: Response) => {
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
 *     description: |
 *       Invalide la session courante de l'utilisateur.
 *       Le token JWT est ajouté à la blacklist (`BlackListedTokens`)
 *       et la session dans `Authentications` est clôturée (`logoutAt`).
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
 *             example:
 *               success: true
 *               message: "Déconnexion réussie"
 *       401:
 *         description: Token absent, invalide ou déjà blacklisté
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: "Non authentifié"
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *     summary: Demander la réinitialisation du mot de passe
 *     description: |
 *       Génère un code de réinitialisation à usage unique et l'envoie par email
 *       si un compte actif correspond à l'adresse fournie.
 *
 *       Pour des raisons de sécurité, la réponse est identique qu'un compte
 *       existe ou non (pas d'énumération d'emails).
 *
 *       Le code expire après 15 minutes et est enregistré dans `PasswordReset`.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ForgotPasswordBody'
 *           example:
 *             email: "jean.rakoto@acme.mg"
 *     responses:
 *       200:
 *         description: Demande traitée (email envoyé si le compte existe)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *             example:
 *               success: true
 *               message: "Si un compte est associé à cet email, vous recevrez un code de réinitialisation"
 *       400:
 *         description: Email manquant dans le corps de la requête
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: "Email requis"
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *     summary: Réinitialiser le mot de passe avec un code
 *     description: |
 *       Permet de définir un nouveau mot de passe en présentant le code
 *       reçu par email via `POST /auth/forgot-password`.
 *
 *       **Règles :**
 *       - Le code doit être valide, non expiré et non encore utilisé.
 *       - Le nouveau mot de passe doit contenir au moins 6 caractères.
 *       - Une fois utilisé, le code est marqué comme `used = true` dans `PasswordReset`.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ResetPasswordBody'
 *           example:
 *             code: "a1b2c3d4e5f6"
 *             newPassword: "NouveauMotDePasse789"
 *     responses:
 *       200:
 *         description: Mot de passe réinitialisé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *             example:
 *               success: true
 *               message: "Mot de passe modifié avec succès"
 *       400:
 *         description: Code invalide, expiré ou déjà utilisé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               code_invalide:
 *                 summary: Code introuvable ou invalide
 *                 value:
 *                   success: false
 *                   message: "Code de réinitialisation invalide"
 *               code_expire:
 *                 summary: Code expiré
 *                 value:
 *                   success: false
 *                   message: "Ce code a expiré, veuillez en demander un nouveau"
 *               code_utilise:
 *                 summary: Code déjà utilisé
 *                 value:
 *                   success: false
 *                   message: "Ce code a déjà été utilisé"
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
 *     summary: Vérifier et renouveler un token JWT
 *     description: |
 *       Vérifie la validité d'un token JWT existant.
 *       - Si le token est valide et non proche de l'expiration, il est retourné tel quel.
 *       - Si le token est proche de l'expiration, un nouveau token est généré et retourné.
 *       - Si le token est blacklisté ou invalide, une erreur 400 est retournée.
 *
 *       Utile pour maintenir la session active côté client sans forcer une reconnexion.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/VerifyTokenBody'
 *           example:
 *             token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *     responses:
 *       200:
 *         description: Token valide (ou nouveau token généré)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/VerifyTokenResponse'
 *             example:
 *               success: true
 *               token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *               message: "Token valide"
 *       400:
 *         description: Token manquant, invalide, expiré ou blacklisté
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               token_manquant:
 *                 summary: Token absent
 *                 value:
 *                   success: false
 *                   message: "Token requis"
 *               token_invalide:
 *                 summary: Token invalide ou expiré
 *                 value:
 *                   success: false
 *                   message: "Token invalide ou expiré"
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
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
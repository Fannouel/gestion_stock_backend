// src/routes/formation/formation.route.ts
import { Router, type Request , type Response} from 'express';
import { uploadImage } from '../../config/multer.config.ts';
import { authAdmin, authMiddleware } from '../../Middlewares/AuthMiddleware.ts';
import {
  getAllFormations,
  getFormationById,
  createFormation,
  updateFormation,
  deleteFormation,
  getPublicFormations,
  getFormationsByEntreprise,
  subscribeToFormation,
  unsubscribeFromFormation,
  getFollowedFormations,
  checkSubscription,
  updateProgress
} from '../../controller/formation/FormationController.ts';
import { authAdminMiddleware } from '../../Middlewares/AuthAdminMiddleware.ts';

const FormationRouter = Router();

/**
 * @swagger
 * tags:
 *   name: Formations
 *   description: Gestion des formations (création, lecture, mise à jour, suppression)
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Formation:
 *       type: object
 *       required:
 *         - titre
 *       properties:
 *         id:
 *           type: integer
 *           description: ID unique de la formation
 *           example: 1
 *         titre:
 *           type: string
 *           description: Titre de la formation
 *           example: "Formation Node.js Avancé"
 *         description:
 *           type: string
 *           description: Description détaillée de la formation
 *           example: "Apprenez les concepts avancés de Node.js"
 *         miniature:
 *           type: string
 *           nullable: true
 *           description: URL de la miniature/vignette de la formation
 *           example: "/uploads/formations/miniatures/1234567890_image.jpg"
 *         dureeMinutes:
 *           type: integer
 *           description: Durée totale de la formation en minutes
 *           default: 0
 *           example: 180
 *         estPublique:
 *           type: boolean
 *           description: Si la formation est accessible à toutes les entreprises
 *           default: false
 *           example: true
 *         idEntreprise:
 *           type: integer
 *           nullable: true
 *           description: ID de l'entreprise propriétaire (si formation privée)
 *           example: 5
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Date de création
 *           example: "2024-01-15T10:30:00.000Z"
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Date de dernière modification
 *           example: "2024-01-16T14:20:00.000Z"
 * 
 *     FormationWithSuivi:
 *       allOf:
 *         - $ref: '#/components/schemas/Formation'
 *         - type: object
 *           properties:
 *             suivi:
 *               $ref: '#/components/schemas/SuiviFormation'
 * 
 *     SuiviFormation:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         idUtilisateur:
 *           type: integer
 *           example: 10
 *         idFormation:
 *           type: integer
 *           example: 5
 *         statut:
 *           type: string
 *           enum: [NON_COMMENCE, EN_COURS, TERMINE, CERTIFIE]
 *           example: "EN_COURS"
 *         progressionPourcent:
 *           type: integer
 *           example: 45
 *         tempsPasseSecondes:
 *           type: integer
 *           example: 5400
 *         derniereLecon:
 *           type: integer
 *           example: 3
 *         dateDebut:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         dateCompletion:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         certificatDelivre:
 *           type: boolean
 *           example: false
 *         lienCertificat:
 *           type: string
 *           nullable: true
 * 
 *     FormationInput:
 *       type: object
 *       required:
 *         - titre
 *       properties:
 *         titre:
 *           type: string
 *           description: Titre de la formation
 *           example: "Formation Node.js Avancé"
 *         description:
 *           type: string
 *           nullable: true
 *           description: Description de la formation
 *           example: "Apprenez les concepts avancés de Node.js"
 *         dureeMinutes:
 *           type: integer
 *           default: 0
 *           description: Durée en minutes
 *           example: 180
 *         estPublique:
 *           type: boolean
 *           default: false
 *           description: Si la formation est publique
 *           example: true
 *         idEntreprise:
 *           type: integer
 *           nullable: true
 *           description: ID entreprise (requis si estPublique = false)
 *           example: 5
 * 
 *     FormationUpdateInput:
 *       type: object
 *       properties:
 *         titre:
 *           type: string
 *           description: Titre de la formation
 *           example: "Formation Node.js Expert"
 *         description:
 *           type: string
 *           nullable: true
 *           description: Description de la formation
 *           example: "Devenez expert en Node.js"
 *         dureeMinutes:
 *           type: integer
 *           description: Durée en minutes
 *           example: 240
 *         estPublique:
 *           type: boolean
 *           description: Si la formation est publique
 *           example: false
 *         idEntreprise:
 *           type: integer
 *           nullable: true
 *           description: ID entreprise
 *           example: 5
 * 
 *     SubscribeInput:
 *       type: object
 *       required:
 *         - idFormation
 *       properties:
 *         idFormation:
 *           type: integer
 *           description: ID de la formation à suivre
 *           example: 5
 * 
 *     ProgressUpdateInput:
 *       type: object
 *       properties:
 *         progressionPourcent:
 *           type: integer
 *           description: Pourcentage de progression (0-100)
 *           example: 75
 *         tempsPasseSecondes:
 *           type: integer
 *           description: Temps passé en secondes
 *           example: 3600
 *         derniereLecon:
 *           type: integer
 *           description: Index de la dernière leçon vue
 *           example: 4
 *         statut:
 *           type: string
 *           enum: [NON_COMMENCE, EN_COURS, TERMINE, CERTIFIE]
 *           description: Statut de la formation
 *           example: "EN_COURS"
 * 
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         error:
 *           type: string
 *           description: Message d'erreur
 *           example: "Formation non trouvée"
 *         details:
 *           type: string
 *           nullable: true
 *           description: Détails supplémentaires sur l'erreur
 *           example: "Le fichier dépasse la taille maximale de 5MB"
 * 
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */

/**
 * @swagger
 * /formation:
 *   get:
 *     summary: Récupère toutes les formations
 *     description: Retourne la liste complète des formations disponibles
 *     tags: [Formations]
 *     responses:
 *       200:
 *         description: Liste des formations récupérées avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Formation'
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.get('/', getAllFormations);

/**
 * @swagger
 * /formation/public:
 *   get:
 *     summary: Récupère toutes les formations publiques
 *     description: Retourne uniquement les formations accessibles à toutes les entreprises
 *     tags: [Formations]
 *     responses:
 *       200:
 *         description: Liste des formations publiques
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Formation'
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.get('/public', getPublicFormations);

/**
 * @swagger
 * /formation/{id}:
 *   get:
 *     summary: Récupère une formation spécifique par son ID
 *     description: Retourne les détails d'une formation en fonction de son identifiant
 *     tags: [Formations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Identifiant unique de la formation
 *         example: 1
 *     responses:
 *       200:
 *         description: Formation récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Formation'
 *       404:
 *         description: Formation non trouvée
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.get('/:id', getFormationById);

/**
 * @swagger
 * /formation/suivies:
 *   get:
 *     summary: Récupère les formations suivies par l'utilisateur connecté
 *     description: Retourne la liste des formations auxquelles l'utilisateur est inscrit
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des formations suivies
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/FormationWithSuivi'
 *       401:
 *         description: Non authentifié
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.get('/suivies', authMiddleware, getFollowedFormations);

/**
 * @swagger
 * /formation/suivi/{idFormation}/check:
 *   get:
 *     summary: Vérifie si l'utilisateur est inscrit à une formation
 *     description: Retourne true si l'utilisateur suit déjà la formation
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idFormation
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la formation à vérifier
 *         example: 5
 *     responses:
 *       200:
 *         description: Statut d'inscription
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 subscribed:
 *                   type: boolean
 *                   example: true
 *       401:
 *         description: Non authentifié
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.get('/suivi/:idFormation/check', authMiddleware, async (req:Request,res:Response)=>{
    const {idFormation} = req.params
    const userId = req.currentUser?.userId!
    try {
      const checkingResponse = await checkSubscription(Number(idFormation),userId)
      res.status(checkingResponse.success ? 200 : 400).send(checkingResponse)
    }catch(error){
      console.log(error)
      res.status(500).send({success:false,message:"Une erreur s'est produite. Veuillez réessayer plus tard."})
    }
});

/**
 * @swagger
 * /formation/suivi:
 *   post:
 *     summary: S'inscrit à une formation
 *     description: Crée un suivi de formation pour l'utilisateur connecté
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SubscribeInput'
 *     responses:
 *       201:
 *         description: Inscription réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuiviFormation'
 *       400:
 *         description: Déjà inscrit ou données invalides
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Formation non trouvée
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.post('/suivi', authMiddleware, async (req:Request,res:Response)=>{
  const {idFormation} = req.body
    const userId = req.currentUser?.userId!
    try {
      const subscribeResponse = await subscribeToFormation(Number(idFormation),userId)
      res.status(subscribeResponse.success ? 200 : 400).send(subscribeResponse)
    }catch(error){
      console.log(error)
      res.status(500).send({success:false,message:"Une erreur s'est produite. Veuillez réessayer plus tard."})
    }
});

/**
 * @swagger
 * /formation/suivi/{idFormation}:
 *   delete:
 *     summary: Se désinscrit d'une formation
 *     description: Supprime le suivi de formation pour l'utilisateur connecté
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idFormation
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la formation à quitter
 *         example: 5
 *     responses:
 *       200:
 *         description: Désinscription réussie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Désinscription réussie"
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Inscription non trouvée
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.delete('/suivi/:idFormation', authMiddleware, unsubscribeFromFormation);

/**
 * @swagger
 * /formation/suivi/{idFormation}:
 *   put:
 *     summary: Met à jour la progression d'une formation
 *     description: Met à jour la progression, le temps passé et le statut
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idFormation
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la formation
 *         example: 5
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProgressUpdateInput'
 *     responses:
 *       200:
 *         description: Progression mise à jour
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuiviFormation'
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Inscription non trouvée
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.put('/suivi/:idFormation', authMiddleware, updateProgress);

/**
 * @swagger
 * /formation:
 *   post:
 *     summary: Crée une nouvelle formation
 *     description: Crée une nouvelle formation avec possibilité d'uploader une miniature
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - titre
 *             properties:
 *               titre:
 *                 type: string
 *                 description: Titre de la formation
 *                 example: "Formation Node.js Avancé"
 *               description:
 *                 type: string
 *                 description: Description de la formation
 *                 example: "Apprenez les concepts avancés de Node.js"
 *               dureeMinutes:
 *                 type: integer
 *                 description: Durée en minutes
 *                 example: 180
 *               estPublique:
 *                 type: boolean
 *                 description: Si la formation est publique
 *                 example: true
 *               idEntreprise:
 *                 type: integer
 *                 description: ID de l'entreprise (si formation privée)
 *                 example: 5
 *               miniature:
 *                 type: string
 *                 format: binary
 *                 description: |
 *                   Image de miniature (JPEG, PNG, GIF, WebP)
 *                   Taille maximale : 5MB
 *                   Formats acceptés : image/jpeg, image/png, image/gif, image/webp
 *     responses:
 *       201:
 *         description: Formation créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Formation'
 *       400:
 *         description: Données invalides ou erreur d'upload
 *       401:
 *         description: Non authentifié - Token JWT manquant ou invalide
 *       403:
 *         description: Non autorisé - Droits admin requis
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.post('/', authAdminMiddleware, uploadImage.single('miniature'), createFormation);

/**
 * @swagger
 * /formation/{id}:
 *   put:
 *     summary: Met à jour une formation existante
 *     description: Met à jour les informations d'une formation avec option de changer la miniature
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Identifiant unique de la formation à mettre à jour
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               titre:
 *                 type: string
 *                 description: Nouveau titre de la formation
 *                 example: "Formation Node.js Expert"
 *               description:
 *                 type: string
 *                 description: Nouvelle description
 *                 example: "Devenez expert en Node.js"
 *               dureeMinutes:
 *                 type: integer
 *                 description: Nouvelle durée en minutes
 *                 example: 240
 *               estPublique:
 *                 type: boolean
 *                 description: Nouveau statut public/privé
 *                 example: false
 *               idEntreprise:
 *                 type: integer
 *                 description: Nouvel ID d'entreprise
 *                 example: 5
 *               miniature:
 *                 type: string
 *                 format: binary
 *                 description: |
 *                   Nouvelle image de miniature (optionnel)
 *                   Taille maximale : 5MB
 *                   Formats acceptés : image/jpeg, image/png, image/gif, image/webp
 *     responses:
 *       200:
 *         description: Formation mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Formation'
 *       404:
 *         description: Formation non trouvée
 *       400:
 *         description: Données invalides ou erreur d'upload
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.put('/:id', authAdminMiddleware, uploadImage.single('miniature'), updateFormation);

/**
 * @swagger
 * /formation/{id}:
 *   delete:
 *     summary: Supprime une formation
 *     description: Supprime définitivement une formation et sa miniature associée
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Identifiant unique de la formation à supprimer
 *         example: 1
 *     responses:
 *       204:
 *         description: Formation supprimée avec succès
 *       404:
 *         description: Formation non trouvée
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.delete('/:id', authAdminMiddleware, deleteFormation);

/**
 * @swagger
 * /formation/entreprise/{idEntreprise}:
 *   get:
 *     summary: Récupère les formations d'une entreprise spécifique
 *     description: Retourne les formations publiques et privées appartenant à une entreprise donnée
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idEntreprise
 *         required: true
 *         schema:
 *           type: integer
 *         description: Identifiant de l'entreprise
 *         example: 5
 *     responses:
 *       200:
 *         description: Liste des formations de l'entreprise
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Formation'
 *       401:
 *         description: Non authentifié
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.get('/entreprise/:idEntreprise', authMiddleware, getFormationsByEntreprise);

export default FormationRouter;
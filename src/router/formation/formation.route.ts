// src/routes/formation.routes.ts
import { Router } from 'express';
import { uploadImage } from '../../config/multer.config.ts';
import { authAdmin, authMiddleware } from '../../Middlewares/AuthMiddleware.ts';
import {
  getAllFormations,
  getFormationById,
  createFormation,
  updateFormation,
  deleteFormation,
} from '../../controller/formation/FormationController.ts';

const FormationRouter = Router();

// Middleware pour gérer l'upload d'image avec gestion d'erreurs
const handleImageUpload = (req: any, res: any, next: any) => {
  uploadImage.single('miniature')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        error: 'Erreur lors de l\'upload de l\'image',
        details: err.message,
      });
    }
    next();
  });
};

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
 *           example: "http://localhost:9000/images/a1b2c3d4.jpg"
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
 *             example:
 *               - id: 1
 *                 titre: "Formation Node.js Débutant"
 *                 description: "Introduction à Node.js"
 *                 miniature: "http://localhost:9000/images/img1.jpg"
 *                 dureeMinutes: 120
 *                 estPublique: true
 *                 idEntreprise: null
 *                 createdAt: "2024-01-15T10:30:00.000Z"
 *                 updatedAt: "2024-01-15T10:30:00.000Z"
 *               - id: 2
 *                 titre: "Formation React Avancé"
 *                 description: "Concepts avancés de React"
 *                 miniature: null
 *                 dureeMinutes: 180
 *                 estPublique: false
 *                 idEntreprise: 5
 *                 createdAt: "2024-01-16T09:15:00.000Z"
 *                 updatedAt: "2024-01-16T09:15:00.000Z"
 *       500:
 *         description: Erreur serveur interne
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               error: "Erreur lors de la récupération des formations"
 */
FormationRouter.get('/', getAllFormations);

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
 *             example:
 *               id: 1
 *               titre: "Formation Node.js Débutant"
 *               description: "Introduction à Node.js"
 *               miniature: "http://localhost:9000/images/img1.jpg"
 *               dureeMinutes: 120
 *               estPublique: true
 *               idEntreprise: null
 *               createdAt: "2024-01-15T10:30:00.000Z"
 *               updatedAt: "2024-01-15T10:30:00.000Z"
 *       404:
 *         description: Formation non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               error: "Formation non trouvée"
 *       500:
 *         description: Erreur serveur interne
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
FormationRouter.get('/:id', getFormationById);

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
 *             example:
 *               id: 3
 *               titre: "Formation Node.js Avancé"
 *               description: "Apprenez les concepts avancés de Node.js"
 *               miniature: "http://localhost:9000/images/uuid-miniature.jpg"
 *               dureeMinutes: 180
 *               estPublique: true
 *               idEntreprise: null
 *               createdAt: "2024-01-17T14:20:00.000Z"
 *               updatedAt: "2024-01-17T14:20:00.000Z"
 *       400:
 *         description: Données invalides ou erreur d'upload
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               titreManquant:
 *                 value:
 *                   error: "Le titre est requis"
 *               fichierInvalide:
 *                 value:
 *                   error: "Format d'image non supporté"
 *                   details: "Formats acceptés: image/jpeg, image/png, image/gif, image/webp"
 *       401:
 *         description: Non authentifié - Token JWT manquant ou invalide
 *       403:
 *         description: Non autorisé - Droits admin requis
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.post('/', authAdmin, handleImageUpload, createFormation);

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
 *             example:
 *               id: 1
 *               titre: "Formation Node.js Expert"
 *               description: "Devenez expert en Node.js"
 *               miniature: "http://localhost:9000/images/nouvelle-miniature.jpg"
 *               dureeMinutes: 240
 *               estPublique: false
 *               idEntreprise: 5
 *               createdAt: "2024-01-15T10:30:00.000Z"
 *               updatedAt: "2024-01-17T15:45:00.000Z"
 *       404:
 *         description: Formation non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       400:
 *         description: Données invalides ou erreur d'upload
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé
 *       500:
 *         description: Erreur serveur interne
 */
FormationRouter.put('/:id', authAdmin, handleImageUpload, updateFormation);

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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Formation supprimée avec succès"
 *       404:
 *         description: Formation non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé
 *       500:
 *         description: Erreur serveur interne
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
FormationRouter.delete('/:id', authAdmin, deleteFormation);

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
FormationRouter.get('/public', (req, res, next) => {
  // Rediriger vers getAllFormations avec un filtre
  req.query.estPublique = 'true';
  getAllFormations(req, res);
});

/**
 * @swagger
 * /formation/entreprise/{idEntreprise}:
 *   get:
 *     summary: Récupère les formations d'une entreprise spécifique
 *     description: Retourne les formations appartenant à une entreprise donnée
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
FormationRouter.get('/entreprise/:idEntreprise', authMiddleware, (req, res, next) => {
  // Rediriger vers getAllFormations avec un filtre
  req.query.idEntreprise = req.params.idEntreprise;
  getAllFormations(req, res);
});

export default FormationRouter;
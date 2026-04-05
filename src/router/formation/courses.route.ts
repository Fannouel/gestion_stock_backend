import { Router } from 'express';
import {
  getAllLecons,
  getLeconById,
  createLecon,
  updateLecon,
  deleteLecon,
  getAllParagraphes,
  getParagrapheById,
  createParagraphe,
  updateParagraphe,
  deleteParagraphe,
} from '../../controller/formation/CoursesController.ts';
import { authAdmin, authMiddleware } from '../../Middlewares/AuthMiddleware.ts';
import { uploadVideo, uploadImage, uploadDocument, uploadAny } from '../../config/multer.config.ts';

const CoursesRouter = Router();

// --- Lecon Routes ---

/**
 * @swagger
 * /formation/cours/lecons/formation/{idFormation}:
 *   get:
 *     summary: Récupère les leçons d'une formation spécifique
 *     description: Retourne les formations publiques et privées appartenant à une entreprise donnée
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idFormation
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
CoursesRouter.get('/lecons/formation/:idFormation', authMiddleware, getAllLecons);

/**
 * @swagger
 * /formation/cours/lecons/{id}:
 *   get:
 *     summary: Récupère les leçons d'une formation spécifique
 *     description: Retourne les formations publiques et privées appartenant à une entreprise donnée
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
CoursesRouter.get('/lecons/:id', authMiddleware, getLeconById);

/**
 * @swagger
 * /formation/cours/lecons:
 *   post:
 *     summary: Crée une nouvelle leçon avec éventuellement une vidéo
 *     tags: [Leçons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               titre:
 *                 type: string
 *               description:
 *                 type: string
 *               idFormation:
 *                 type: integer
 *               ordre:
 *                 type: integer
 *               contenuTexte:
 *                 type: string
 *               format:
 *                 type: string
 *                 description: VIDEO / TEXT / IMAGE
 *               fichierVideo:
 *                 type: string
 *                 format: binary
 *                 description: Fichier vidéo (MP4, WebM, OGG)
 *     responses:
 *       201:
 *         description: Leçon créée avec succès
 *       400:
 *         description: Erreur de validation ou d'upload
 *       500:
 *         description: Erreur serveur
 */
CoursesRouter.post(
  '/lecons',
  authAdmin,
  uploadVideo.single('fichierVideo'),
  createLecon
);

/**
 * @swagger
 * /formation/cours/lecons/{id}:
 *   put:
 *     summary: Met à jour une leçon existante avec option pour remplacer la vidéo
 *     tags: [Leçons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID de la leçon à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               titre:
 *                 type: string
 *               description:
 *                 type: string
 *               fichierVideo:
 *                 type: string
 *                 format: binary
 *                 description: Nouvelle vidéo (optionnel)
 *     responses:
 *       200:
 *         description: Leçon mise à jour avec succès
 */
CoursesRouter.put(
  '/lecons/:id',
  authAdmin,
  uploadVideo.single('fichierVideo'),
  updateLecon
);

CoursesRouter.delete('/lecons/:id', authAdmin, deleteLecon);

// --- Paragraphe Routes ---
/**
 * @swagger
 * /formation/cours/lecons/paragraphes/:
 *   get:
 *     summary: Récupère les paragraphes d'une formation spécifique
 *     description: Retourne les formations publiques et privées appartenant à une entreprise donnée
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des paragraphes de la leçon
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
CoursesRouter.get('/paragraphes', authMiddleware, getAllParagraphes);

/**
 * @swagger
 * /formation/cours/lecons/paragraphes/{id}:
 *   get:
 *     summary: Récupère les leçons d'une formation spécifique
 *     description: Retourne les formations publiques et privées appartenant à une entreprise donnée
 *     tags: [Formations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Identifiant du paragraphe
 *         example: 5
 *     responses:
 *       200:
 *         description: Le paragraphe identifié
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
CoursesRouter.get('/paragraphes/:id', authMiddleware, getParagrapheById);

/**
 * @swagger
 * /formation/cours/paragraphes:
 *   post:
 *     summary: Crée un nouveau paragraphe avec éventuellement un média
 *     tags: [Leçons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               titre:
 *                 type: string
 *               contenu:
 *                 type: string
 *               idLecon:
 *                 type: integer
 *               fichierMedia:
 *                 type: string
 *                 format: binary
 *                 description: Fichier image, vidéo ou document
 *     responses:
 *       201:
 *         description: Paragraphe créé avec succès
 */
CoursesRouter.post(
  '/paragraphes',
  authAdmin,
  uploadAny.single('fichierMedia'),
  createParagraphe
);

/**
 * @swagger
 * /formation/cours/paragraphes/{id}:
 *   put:
 *     summary: Met à jour un paragraphe existant avec option pour remplacer le média
 *     tags: [Leçons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID du paragraphe à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               titre:
 *                 type: string
 *               contenu:
 *                 type: string
 *               fichierMedia:
 *                 type: string
 *                 format: binary
 *                 description: Nouveau média (optionnel)
 *     responses:
 *       200:
 *         description: Paragraphe mis à jour avec succès
 */
CoursesRouter.put(
  '/paragraphes/:id',
  authAdmin,
  uploadAny.single('fichierMedia'),
  updateParagraphe
);

CoursesRouter.delete('/paragraphes/:id', authAdmin, deleteParagraphe);

export default CoursesRouter;
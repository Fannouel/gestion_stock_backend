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
import { uploadVideo, uploadImage, uploadDocument, uploadAny } from '../../config/multer.config.ts'; // Ajoutez cette ligne

const CoursesRouter = Router();

// Middleware Multer pour les uploads
const handleFileUpload = (uploadMiddleware: any) => (req: any, res: any, next: any) => {
  uploadMiddleware(req, res, (err: any) => {
    if (err) {
      return res.status(400).json({
        error: 'Erreur lors de l\'upload du fichier',
        details: err.message,
      });
    }
    next();
  });
};

// --- Lecon Routes ---

CoursesRouter.get('/lecons/formation/:idFormation', authMiddleware, getAllLecons);

CoursesRouter.get('/lecons/:id', authMiddleware, getLeconById);

/**
 * @swagger
 * /formation/lecons:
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
 *               fichierVideo:
 *                 type: string
 *                 format: binary
 *                 description: Fichier vidéo (MP4, WebM, OGG)
 *     responses:
 *       201:
 *         description: Leçon créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Lecon'
 *                 message:
 *                   type: string
 *       400:
 *         description: Erreur de validation ou d'upload
 *       500:
 *         description: Erreur serveur
 */
CoursesRouter.post(
  '/lecons',
  authAdmin,
  handleFileUpload(uploadVideo.single('fichierVideo')),
  createLecon
);

/**
 * @swagger
 * /formation/lecons/{id}:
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
  handleFileUpload(uploadVideo.single('fichierVideo')),
  updateLecon
);

CoursesRouter.delete('/lecons/:id', authAdmin, deleteLecon);

// --- Paragraphe Routes ---

CoursesRouter.get('/paragraphes', authMiddleware, getAllParagraphes);

CoursesRouter.get('/paragraphes/:id', authMiddleware, getParagrapheById);

/**
 * @swagger
 * /formation/paragraphes:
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
  handleFileUpload(uploadAny.single('fichierMedia')),
  createParagraphe
);

/**
 * @swagger
 * /formation/paragraphes/{id}:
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
  handleFileUpload(uploadAny.single('fichierMedia')),
  updateParagraphe
);

CoursesRouter.delete('/paragraphes/:id', authAdmin, deleteParagraphe);

export default CoursesRouter;
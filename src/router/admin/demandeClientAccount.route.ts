import { Router, type Request, type Response } from 'express';
import {
  listerDemandes,
  getDemande,
  traiterDemande,
} from '../../controller/admin/ClientAdminAccountController.ts';
import { validateTraiterDemande } from '../../Middlewares/ValidationMiddleware.ts';
import type { CurrentAdmin, DemandeListQuery, TraiterDemandePayload } from '../../interfaces/interfaces.ts';
import type { CurrentUser } from '../../interfaces/interfaces.ts';
import type { StatutDemande } from '../../generated/prisma/index.js';

// authMiddleware et superAdminMiddleware = vos middlewares existants
import { authMiddleware, superAdmin } from '../../Middlewares/AuthMiddleware.ts';
import { authAdminMiddleware } from '../../Middlewares/AuthAdminMiddleware.ts';

const demandeBackofficeRouter = Router();

// Toutes les routes sont protégées : token JWT + rôle SUPERADMIN
demandeBackofficeRouter.use(authAdminMiddleware);

/**
 * @swagger
 * /admin/account/demandes:
 *   get:
 *     summary: Lister les demandes de compte (avec filtre par statut)
 *     tags: [Backoffice - Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: statut
 *         schema:
 *           type: string
 *           enum: [EN_ATTENTE, EN_COURS, APPROUVE, REJETE]
 *         description: Filtrer par statut
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Liste paginée des demandes
 */
demandeBackofficeRouter.get('/demandes', async (req: Request, res: Response) => {
  try {
    const query: DemandeListQuery = {
      statut: req.query.statut as StatutDemande | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 20,
    };

    const result = await listerDemandes(query);
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /admin/account/demandes/{id}:
 *   get:
 *     summary: Détail d'une demande
 *     tags: [Backoffice - Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détail complet de la demande
 *       404:
 *         description: Demande introuvable
 */
demandeBackofficeRouter.get('/demandes/:id', async (req: Request, res: Response) => {
  try {
    const demande = await getDemande(Number(req.params.id));
    res.json({ success: true, data: demande });
  } catch (error: any) {
    const isNotFound = error.message?.includes('introuvable');
    res.status(isNotFound ? 404 : 500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /admin/account/demandes/{id}/traiter:
 *   patch:
 *     summary: Traiter une demande (passer EN_COURS, APPROUVE ou REJETE)
 *     tags: [Backoffice - Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [statut]
 *             properties:
 *               statut:
 *                 type: string
 *                 enum: [EN_COURS, APPROUVE, REJETE]
 *               motifRejet:
 *                 type: string
 *                 description: Obligatoire si statut = REJETE
 *               passwordTemporaire:
 *                 type: string
 *                 description: Obligatoire si statut = APPROUVE
 *               noteInterne:
 *                 type: string
 *     responses:
 *       200:
 *         description: Demande traitée avec succès
 *       400:
 *         description: Validation échouée
 *       404:
 *         description: Demande introuvable
 *       409:
 *         description: Demande déjà traitée définitivement
 */
demandeBackofficeRouter.patch(
  '/demandes/:id/traiter',
  validateTraiterDemande,
  async (req: Request, res: Response) => {
    try {
      const currentUser = req.currentAdmin;
      const payload = req.body as TraiterDemandePayload;

      const updated = await traiterDemande(
        Number(req.params.id),
        payload,
        currentUser?.userId!
      );

      const messages: Record<string, string> = {
        EN_COURS: 'Demande passée en cours de traitement',
        APPROUVE: 'Compte créé avec succès. Un email de confirmation a été envoyé au client.',
        REJETE: 'Demande rejetée. Un email de notification a été envoyé au client.',
      };

      res.json({
        success: true,
        message: messages[payload.statut],
        data: {
          id: (updated as any).id,
          reference: (updated as any).reference,
          statut: (updated as any).statut,
          traiteLe: (updated as any).traiteLe,
        },
      });
    } catch (error: any) {
      const isNotFound = error.message?.includes('introuvable');
      const isConflict = error.message?.includes('définitivement');
      const status = isNotFound ? 404 : isConflict ? 409 : 500;
      res.status(status).json({ success: false, message: error.message });
    }
  }
);

export default demandeBackofficeRouter;
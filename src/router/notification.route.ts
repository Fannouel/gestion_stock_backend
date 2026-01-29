import { Router } from 'express';
import { NotificationController } from '../controller/Notifications/NotificationsController.ts';
import { authMiddleware } from '../Middlewares/AuthMiddleware.ts';

const NotificationRouter = Router();

/**
 * @swagger
 * /notifications/:
 *   get:
 *     summary: Lister les notifications
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lister les notifications reliant à une entreprise
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Vente'
 */
NotificationRouter.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.currentUser!.userId;
    const entrepriseId = req.currentUser!.idEntreprise;

    const notifications = await NotificationController.getUserNotifications(
      userId,
      entrepriseId,
      req.query.take ? Number(req.query.take) : 20,
      req.query.skip ? Number(req.query.skip) : 0
    );

    const unreadCount = await NotificationController.getUnreadCount(userId, entrepriseId);

    res.json({ notifications, unreadCount });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la récupération des notifications' });
  }
});

/**
 * @swagger
 * /notifications/[id]/read:
 *   get:
 *     summary: Marquer une notification comme lue
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Marquer une notification comme lue par un utilisateur
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Vente'
 */
NotificationRouter.post('/:id/read', authMiddleware, async (req, res) => {
  try {
    const userId = req.currentUser!.userId;
    const notificationId = Number(req.params.id);

    await NotificationController.markAsRead(userId, notificationId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du marquage comme lu' });
  }
});

export default NotificationRouter;
// src/config/socket.handlers.ts
import type { Server } from 'socket.io';
import { NotificationSocketService } from '../services/notification.service.ts';
import { verifyToken } from '../utils/Auth/auth.utils.ts';

export const setupSocketHandlers = (io: Server) => {

  // ✅ Middleware d'authentification
  io.use(async (socket: any, next: Function) => {
    try {
      const token =
        socket.handshake.auth.token ||
        socket.handshake.headers.authorization;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = await verifyToken(token.replace('Bearer ', ''));
      socket.userId = decoded.userId;
      socket.idEntreprise = decoded.idEntreprise;
      socket.roles = decoded.roles;

      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket: any) => {  // ✅ async ici
    console.log(`🔌 Client connected: ${socket.id} (User: ${socket.userId})`);

    // Rejoindre les rooms
    if (socket.userId) {
      socket.join(`user-${socket.userId}`);
    }
    if (socket.idEntreprise) {
      socket.join(`entreprise-${socket.idEntreprise}`);
    }
    if (socket.roles?.includes('ADMIN')) {
      socket.join('admins');
    }

    // ✅ await ajouté — sans ça le compteur pouvait partir avant que la room soit jointe
    if (socket.userId && socket.idEntreprise) {
      try {
        await NotificationSocketService.sendUnreadCount(socket.userId, socket.idEntreprise);
      } catch (err) {
        console.error('Error sending unread count on connect:', err);
      }
    }

    // Marquer une notification comme lue
    socket.on('mark-notification-read', async (data: { notificationId: number }) => {
      try {
        if (!socket.userId) return;
        await NotificationSocketService.markAsRead(socket.userId, data.notificationId);
        await NotificationSocketService.sendUnreadCount(socket.userId, socket.idEntreprise);
      } catch (error) {
        socket.emit('error', { message: 'Failed to mark notification as read' });
      }
    });

    // Demander le compteur de notifications non lues
    socket.on('get-unread-count', async () => {
      try {
        if (!socket.userId || !socket.idEntreprise) return;
        await NotificationSocketService.sendUnreadCount(socket.userId, socket.idEntreprise);
      } catch (error) {
        socket.emit('error', { message: 'Failed to get unread count' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });
};
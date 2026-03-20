import { PrismaClient } from "../../generated/prisma/index.js";
import { sendNotification } from "../../utils/tasks/NotificationGenerator.ts";

const prisma = new PrismaClient();

export class NotificationController {
  /**
   * Crée une notification et l'associe automatiquement à tous les utilisateurs de l'entreprise
   */
  static async createAndNotify(
    idEntreprise: number,
    type: 'AJOUT_PRODUIT' | 'APPROVISIONNEMENT' | string,
    titre: string,
    message: string,
    data?: any
  ) {
    // 1. Créer la notification unique
    const notification = await prisma.notification.create({
      data: {
        idEntreprise,
        type,
        titre,
        message,
        data: data || null,
      },
    });

    // 2. Associer automatiquement à tous les utilisateurs de l'entreprise (non lu)
    const users = await prisma.utilisateur.findMany({
      where: {
        profession: {
          entreprise: { id: idEntreprise },
        },
      },
      select: { id: true },
    });

    const userNotifs = users.map(user => ({
      userId: user.id,
      notificationId: notification.id,
      lu: false,
    }));

    if (userNotifs.length > 0) {
      await prisma.userNotification.createMany({
        data: userNotifs,
      });
    }

    sendNotification(
      {
        icon: type==="APPROVISIONNEMENT" ? "truck" : "factory",
        message,
        typeNotif: "INFO",
        idEntreprise,
        data,
        emitType: "PRIVATE",
        createdAt: new Date().toLocaleString(),
        socketEvent:"stock-mouvement"
      }
    )

    return notification;
  }

  /**
   * Marquer une notification comme lue pour un utilisateur spécifique
   */
  static async markAsRead(userId: number, notificationId: number) {
    await prisma.userNotification.upsert({
      where: {
        userId_notificationId: { userId, notificationId },
      },
      create: {
        userId,
        notificationId,
        lu: true,
        luAt: new Date(),
      },
      update: {
        lu: true,
        luAt: new Date(),
      },
    });
  }

  /**
   * Récupérer les notifications d’un utilisateur avec leur statut lu
   */
  static async getUserNotifications(
    userId: number,
    idEntreprise: number,
    take = 20,
    skip = 0
  ) {
    return prisma.notification.findMany({
      where: { idEntreprise },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
      include: {
        userReads: {
          where: { userId },
          select: { lu: true, luAt: true },
        },
      },
    }).then((notifs) =>
      notifs.map(n => ({
        ...n,
        lu: n.userReads[0]?.lu ?? false,
        luAt: n.userReads[0]?.luAt ?? null,
      }))
    );
  }

  /**
   * Compter les notifications non lues pour un utilisateur
   */
  static async getUnreadCount(userId: number, idEntreprise: number): Promise<number> {
    return prisma.notification.count({
      where: {
        idEntreprise,
        userReads: {
          none: { userId }, // pas encore lu par cet utilisateur
        },
      },
    });
  }
}
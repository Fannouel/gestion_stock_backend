import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();

export default class AuthenticationTracker {
  /**
   * Enregistre une nouvelle connexion
   */
  static async logLogin(userId: number, req: any): Promise<void> {
    const ipAddress = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").toString();
    const userAgent = req.headers["user-agent"] || "unknown";

    await prisma.authentications.create({
      data: {
        idUser: userId,
        ipAddress,
        userAgent,
        loginAt: new Date(),
        success: true,
      },
    });
  }

  /**
   * Enregistre une déconnexion (ferme la session active)
   */
  static async logLogout(userId: number): Promise<void> {
    await prisma.authentications.updateMany({
      where: {
        idUser: userId,
        logoutAt: null, // seulement les sessions encore ouvertes
      },
      data: {
        logoutAt: new Date(),
      },
    });
  }

  /**
   * Récupère l'historique des connexions d'un utilisateur
   */
  static async getUserConnections(
    userId: number,
    limit = 20,
    skip = 0
  ) {
    return await prisma.authentications.findMany({
      where: { idUser: userId },
      orderBy: { loginAt: "desc" },
      take: limit,
      skip,
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        loginAt: true,
        logoutAt: true,
        success: true,
      },
    });
  }

  /**
   * Sessions actuellement actives (logoutAt = null)
   */
  static async getActiveSessions(userId: number) {
    return await prisma.authentications.findMany({
      where: {
        idUser: userId,
        logoutAt: null,
      },
    });
  }
}
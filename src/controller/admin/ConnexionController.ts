import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { PrismaClient } from "../../generated/prisma/index.js";
import AuthenticationTracker from "../../utils/tasks/AuthenticationTracker.ts";

const prisma:PrismaClient = new PrismaClient()

export default class ConnexionController {
  
  static async getMyConnections(currentUser: CurrentUser, limit = 20) {
    return await AuthenticationTracker.getUserConnections(currentUser.userId, limit);
  }

  static async getUserConnections(userId: number, currentUser: CurrentUser, limit = 20) {
    if (currentUser.role !== "ADMIN") {
      throw new Error("Accès refusé");
    }

    // Vérifier que l'utilisateur appartient à la même entreprise
    const targetUser = await prisma.utilisateur.findFirst({
      where: { id: userId, profession: { idEntreprise: currentUser.idEntreprise } },
    });

    if (!targetUser) throw new Error("Utilisateur introuvable");

    return await AuthenticationTracker.getUserConnections(userId, limit);
  }

  static async getActiveSessions(currentUser: CurrentUser) {
    if (currentUser.role !== "ADMIN") throw new Error("Accès refusé");
    return await AuthenticationTracker.getActiveSessions(currentUser.userId);
  }
}
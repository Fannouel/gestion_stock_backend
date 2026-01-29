import { PrismaClient, type Pointage } from "../../generated/prisma/index.js";

const prisma = new PrismaClient();

export default class PointageController {
  /**
   * Enregistre l'entrée d'un utilisateur
   * Vérifie qu'il n'y a pas déjà un pointage en cours aujourd'hui
   */
  static async enter(idUser: number): Promise<Pointage> {
    // Obtenir le début et la fin de la journée
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Vérifier si un pointage existe déjà pour aujourd'hui sans sortie
    const existingPointage = await prisma.pointage.findFirst({
      where: {
        idUser,
        in: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      orderBy: {
        in: 'desc'
      }
    });

    // Si un pointage existe déjà aujourd'hui, le retourner
    if (existingPointage) {
      throw new Error("Un pointage existe déjà pour aujourd'hui. Utilisez la méthode 'out' pour enregistrer la sortie.");
    }

    console.log(idUser)

    // Créer un nouveau pointage avec uniquement l'heure d'entrée
    return await prisma.pointage.create({
      data: {
        in: new Date(),
        out: new Date(0), // Date par défaut pour indiquer "pas encore sorti"
        idUser,
      },
    });
  }

  /**
   * Enregistre la sortie d'un utilisateur
   * Met à jour le dernier pointage non terminé
   */
  static async out(idUser: number): Promise<Pointage> {
    // Trouver le dernier pointage sans sortie valide (out = epoch 0)
    const pointageEnCours = await prisma.pointage.findFirst({
      where: {
        idUser,
        out: new Date(0), // Pointage non terminé
      },
      orderBy: {
        in: 'desc',
      },
    });

    if (!pointageEnCours) {
      throw new Error("Aucun pointage d'entrée trouvé. Veuillez d'abord pointer votre entrée.");
    }

    // Vérifier que l'entrée n'est pas dans le futur
    if (pointageEnCours.in > new Date()) {
      throw new Error("Erreur: l'heure d'entrée est dans le futur.");
    }

    const finalPointTime = new Date()

    const duree = Math.round(
      (finalPointTime.getTime() - pointageEnCours.in.getTime()) / (1000 * 60 * 60)
    )

    // Mettre à jour avec l'heure de sortie
    const updated = await prisma.pointage.update({
      where: {
        id: pointageEnCours.id,
      },
      data: {
        out: finalPointTime,
        duration: duree
      },
    });

    return updated
  }

  /**
   * Récupère l'historique des pointages d'un utilisateur
   */
  static async pointRegister(idUser: number): Promise<Pointage[]> {
    return await prisma.pointage.findMany({
      where: {
        idUser,
      },
      orderBy: {
        in: 'desc',
      },
      include: {
        utilisateur: {
          select: {
            nom: true,
            email: true,
          },
        },
      },
    });
  }

  /**
   * Récupère les pointages d'un utilisateur pour une période donnée
   */
  static async getPointagesByPeriod(
    idUser: number,
    startDate: Date,
    endDate: Date
  ): Promise<Pointage[]> {
    return await prisma.pointage.findMany({
      where: {
        idUser,
        in: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: {
        in: 'asc',
      },
    });
  }

  /**
   * Calcule le temps de travail total pour une période
   */
  static async calculateWorkingHours(
    idUser: number,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const pointages = await this.getPointagesByPeriod(idUser, startDate, endDate);

    let totalMilliseconds = 0;

    for (const pointage of pointages) {
      // Ignorer les pointages non terminés
      if (pointage.out.getTime() === 0) {
        continue;
      }

      const duration = pointage.out.getTime() - pointage.in.getTime();
      totalMilliseconds += duration;
    }

    // Retourner en heures
    return totalMilliseconds / (1000 * 60 * 60);
  }

  /**
   * Vérifie si un utilisateur a déjà pointé aujourd'hui
   */
  static async hasPointedToday(idUser: number): Promise<boolean> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const pointage = await prisma.pointage.findFirst({
      where: {
        idUser,
        in: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    return pointage !== null;
  }

  /**
   * Récupère le pointage actuel (en cours) d'un utilisateur
   */
  static async getCurrentPointage(idUser: number): Promise<Pointage | null> {
    return await prisma.pointage.findFirst({
      where: {
        idUser,
        out: new Date(0), // Pointage non terminé
      },
      orderBy: {
        in: 'desc',
      },
    });
  }
}
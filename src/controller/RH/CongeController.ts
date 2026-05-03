// src/controller/RH/CongeController.ts
import { socketManager } from "../../config/socket.manager.ts";
import { PrismaClient, TypeConge as PrismaTypeConge } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma = new PrismaClient();

// Réponse standardisée
export interface ResponseConge {
  success: boolean;
  message?: string;
  data?: any;
}

// Input pour création de congé
export interface NewConge {
  idUser: number;
  type: PrismaTypeConge; // Utilise directement l'enum Prisma
  dateDebut: string; // ISO string ou YYYY-MM-DD
  dateFin: string;
  motif: string;
}

// Interface pour le congé retourné (optionnel, pour typage fort)
export interface CongeDetail {
  id: number;
  idUser: number;
  type: PrismaTypeConge;
  dateDebut: Date;
  dateFin: Date;
  motif: string;
  valide: boolean;
  utilisateur: {
    nom: string;
    prenom?: string;
    email: string;
  };
}

export default class CongeController {
  // Lister tous les congés de l'entreprise (Admin uniquement)
  static async getAll(user: CurrentUser): Promise<ResponseConge> {
    const conges = await prisma.conge.findMany({
      where: {
        utilisateur: {
          profession: {
            idEntreprise: user.idEntreprise,
          },
        },
      },
      include: {
        utilisateur: {
          select: {
            id: true,
            nom: true,
            email: true,
          },
        },
      },
      orderBy: { dateDebut: "desc" },
    });

    return { success: true, data: conges };
  }

  // Congés + solde d'un employé spécifique
  static async getCongesByUser(idUser: number, user: CurrentUser): Promise<ResponseConge> {
    const employe = await prisma.utilisateur.findFirst({
      where: {
        id: idUser,
        profession: {
          idEntreprise: user.idEntreprise,
        },
      },
      select: {
        id: true,
        nom: true,
        email: true,
      },
    });

    if (!employe) {
      return { success: false, message: "Employé introuvable ou n'appartient pas à votre entreprise." };
    }

    const conges = await prisma.conge.findMany({
      where: { idUser },
      include: {
        utilisateur: {
          select: { nom: true, email: true },
        },
      },
      orderBy: { dateDebut: "desc" },
    });

    const soldeSimple = await this.getSoldeCongeSimple(idUser, user.idEntreprise);

    return {
      success: true,
      data: {
        employe,
        conges,
        soldeCongeSimple: soldeSimple,
      },
    };
  }

  // Solde uniquement
  static async getSoldeByUser(idUser: number, user: CurrentUser): Promise<ResponseConge> {
    const employe = await prisma.utilisateur.findFirst({
      where: {
        id: idUser,
        profession: { idEntreprise: user.idEntreprise },
      },
    });

    if (!employe) {
      return { success: false, message: "Employé introuvable." };
    }

    const solde = await this.getSoldeCongeSimple(idUser, user.idEntreprise);

    return {
      success: true,
      data: { idUser, soldeCongeSimple: solde },
    };
  }

  // Créer une demande de congé
  static async demanderConge(data: NewConge, user: CurrentUser): Promise<ResponseConge> {
    const { idUser, type, dateDebut, dateFin, motif } = data;

    const debut = new Date(dateDebut);
    const fin = new Date(dateFin);

    if (isNaN(debut.getTime()) || isNaN(fin.getTime())) {
      return { success: false, message: "Dates invalides." };
    }

    if (fin < debut) {
      return { success: false, message: "La date de fin doit être postérieure à la date de début." };
    }

    // Vérifier que l'employé appartient à l'entreprise
    const employe = await prisma.utilisateur.findFirst({
      where: {
        id: idUser,
        profession: { idEntreprise: user.idEntreprise },
      },
    });

    if (!employe) {
      return { success: false, message: "Employé non autorisé." };
    }

    const joursDemandes = this.calculerJoursOuvres(debut, fin);

    // Contrôle solde pour congé SIMPLE
    if (type === PrismaTypeConge.SIMPLE) {
      const solde = await this.getSoldeCongeSimple(idUser, user.idEntreprise);
      if (joursDemandes > solde) {
        return {
          success: false,
          message: `Solde insuffisant : ${solde} jour(s) disponible(s), ${joursDemandes} demandé(s).`,
        };
      }
    }

    const conge = await prisma.conge.create({
      data: {
        idUser,
        type,
        dateDebut: debut,
        dateFin: fin,
        motif,
        valide: type === PrismaTypeConge.FERIE,
      },
      include: {
        utilisateur: {
          select: { nom: true, email:true },
        },
      },
    });

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({
        type: "Demande de congé",
        data: {
          congeId: conge.id,
          employe: `${employe.nom}`,
          type,
          jours: joursDemandes,
        },
      }),
    });

    return { success: true, data: conge, message: "Demande de congé enregistrée." };
  }

  // Valider / Refuser (Admin uniquement)
  static async validerConge(id: number, valide: boolean, user: CurrentUser): Promise<ResponseConge> {
    const conge = await prisma.conge.findUnique({
      where: { id },
      include: {
        utilisateur: {
          select: {
            profession: true,
          },
        },
      },
    });

    if (!conge) {
      return { success: false, message: "Congé introuvable." };
    }

    if (!conge.utilisateur.profession || conge.utilisateur.profession.idEntreprise !== user.idEntreprise) {
      return { success: false, message: "Accès refusé." };
    }

    if (conge.type === PrismaTypeConge.FERIE) {
      return { success: false, message: "Les jours fériés sont automatiquement validés." };
    }

    const updated = await prisma.conge.update({
      where: { id },
      data: { valide },
    });

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({
        type: valide ? "Validation de congé" : "Refus de congé",
        data: { congeId: id, employeId: conge.idUser },
      }),
    });

    socketManager.emitToUser(user.userId,"Demande congé",valide?"Votre congé a été validé":"Votre congé a été refusé")

    return {
      success: true,
      data: updated,
      message: valide ? "Congé validé." : "Congé refusé.",
    };
  }

  // Annuler un congé
  static async annulerConge(id: number, user: CurrentUser): Promise<ResponseConge> {
    const conge = await prisma.conge.findUnique({
      where: { id },
      include: {
        utilisateur: {
          include: {
            profession: true,
          },
        },
      },
    });

    if (!conge) {
      return { success: false, message: "Congé introuvable." };
    }

    if (!conge.utilisateur.profession || conge.utilisateur.profession.idEntreprise !== user.idEntreprise) {
      return { success: false, message: "Accès refusé." };
    }

    // Seul l'employé ou un admin peut annuler
    if (conge.valide && conge.idUser !== user.userId && user.role.toString()!=="ADMIN") {
      return { success: false, message: "Impossible d'annuler un congé déjà validé." };
    }

    const deleted = await prisma.conge.delete({
      where: { id },
    });

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({
        type: "Annulation de congé",
        data: { congeId: id, employeId: conge.idUser },
      }),
    });

    return { success: true, data: deleted, message: "Congé annulé avec succès." };
  }

  // Calcul du solde de congé simple (2 jours par mois depuis dateEmbauche)
  private static async getSoldeCongeSimple(idUser: number, idEntreprise: number): Promise<number> {
    const employe = await prisma.utilisateur.findFirst({
      where: {
        id: idUser,
        profession: { idEntreprise },
      },
      select: { dateEmbauche: true },
    });

    if (!employe?.dateEmbauche) {
      return 0;
    }

    const embauche = new Date(employe.dateEmbauche);
    const aujourdHui = new Date();

    // Calcul des mois complets travaillés
    let moisTravailles =
      (aujourdHui.getFullYear() - embauche.getFullYear()) * 12 +
      (aujourdHui.getMonth() - embauche.getMonth());

    // Si on est en début de mois, on ne compte pas le mois en cours
    if (aujourdHui.getDate() < embauche.getDate()) {
      moisTravailles -= 1;
    }

    const soldeTheorique = Math.max(0, moisTravailles * 2);

    // Congés SIMPLE déjà pris et validés
    const congesPris = await prisma.conge.findMany({
      where: {
        idUser,
        type: PrismaTypeConge.SIMPLE,
        valide: true,
      },
    });

    const joursPris = congesPris.reduce((acc, c) => {
      return acc + this.calculerJoursOuvres(new Date(c.dateDebut), new Date(c.dateFin));
    }, 0);

    return Math.max(0, soldeTheorique - joursPris);
  }

  // Compte les jours ouvrés (lundi à vendredi)
  private static calculerJoursOuvres(debut: Date, fin: Date): number {
    let count = 0;
    const current = new Date(debut);
    current.setHours(0, 0, 0, 0);

    while (current <= fin) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        count++;
      }
      current.setDate(current.getDate() + 1);
    }
    return count;
  }
}
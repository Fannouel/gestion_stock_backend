import { hash } from "bcrypt";
import { PrismaClient, type Activities, type Cnaps, type Conge, type Profession } from "../../generated/prisma/index.js";
import type { CurrentUser, User, UserPost } from "../../interfaces/interfaces.ts";
import { endOfDay, startOfDay } from "date-fns";

const prisma: PrismaClient = new PrismaClient()

interface UserWithProfession extends User {
    id: number;
    nom: string;
    email: string;
    role: string;
    salaire: number | null;
    profession: {
        poste: string;
    } | null
}

export const getAllUsers = async (user: CurrentUser): Promise<UserWithProfession[]> => {
    return await prisma.utilisateur.findMany({
        select: {
            id: true,
            nom: true,
            email: true,
            role: true,
            salaire: true,
            profession: {
                select: {
                    poste: true
                }
            },
            conges: true
        },
        where: {
            profession: {
                idEntreprise: user.idEntreprise
            },
            id: {
                not: user.userId
            }
        },
        orderBy: { nom: 'asc' }
    })
}

interface UserById {
    email: string;
    nom: string;
    cnaps: Cnaps | null;
    profession: Profession;
    salaire:number;
    activities: Activities[];
    cin: string;
    dateEmbauche: Date;
    boolcnaps: boolean;
    telephone: string;
    conges: Conge[];
}

export const getUserById = async (id: number, user: CurrentUser): Promise<User> => {
    return await prisma.utilisateur.findUniqueOrThrow({
        where: { id, profession: { idEntreprise: user.idEntreprise } },
        select: {
            nom: true,
            email: true,
            cnaps: true,
            profession: true,
            salaire: true,
            activities: true,
            cin: true,
            dateEmbauche: true,
            boolcnaps: true,
            conges: true
        }
    });
}

// ─────────────────────────────────────────────
// Mise à jour d'un utilisateur
// ─────────────────────────────────────────────

export interface UserUpdatePayload {
    nom?: string;
    email?: string;
    telephone?: string;
    cin?: string;
    sexe?: "HOMME" | "FEMME";
    situation?: "MARIE" | "CELIBATAIRE";
    enfants?: number;
    idProfession?: number;
    role?: "ADMIN" | "USER";
    boolcnaps?: boolean;
    numeroCnaps?: string;
    dateEmbauche?: Date;
    mdp?: string;
    salaire?:number;
}

/**
 * Met à jour les informations d'un utilisateur appartenant à l'entreprise du currentUser.
 */
export const updateUser = async (
    id: number,
    data: UserUpdatePayload,
    currentUser: CurrentUser
) => {
    // Vérifier que l'utilisateur appartient bien à l'entreprise
    const existing = await prisma.utilisateur.findUnique({
        where: { id },
        include: { profession: true }
    });

    if (!existing || !existing.profession || existing.profession.idEntreprise !== currentUser.idEntreprise) {
        return {
            successs: false,
            message: "Utilisateur introuvable ou accès non autorisé."
        }
    }

    // Si le poste change, vérifier que la nouvelle profession appartient à la même entreprise
    if (data.idProfession) {
        const profession = await prisma.profession.findUnique({
            where: { id: data.idProfession }
        });
        if (!profession || profession.idEntreprise !== currentUser.idEntreprise) {
            return {
                successs: false,
                message: "Profession introuvable ou non autorisée."
            }
        }
    }

    // Hacher le mot de passe si fourni
    const mdpHash = data.mdp ? await hash(data.mdp, 12) : undefined;

    const result = await prisma.utilisateur.update({
        where: { id },
        data: {
            ...(data.nom && { nom: data.nom }),
            ...(data.email && { email: data.email }),
            ...(data.telephone && { telephone: data.telephone }),
            ...(data.cin && { cin: data.cin }),
            ...(data.sexe && { sexe: data.sexe }),
            ...(data.situation && { situation: data.situation }),
            ...(data.enfants !== undefined && { enfants: data.enfants }),
            ...(data.idProfession && { idProfession: data.idProfession }),
            ...(data.role && { role: data.role }),
            ...(data.boolcnaps !== undefined && { boolcnaps: data.boolcnaps }),
            ...(data.numeroCnaps && { numeroCnaps: data.numeroCnaps }),
            ...(data.dateEmbauche && { dateEmbauche: new Date(data.dateEmbauche) }),
            ...(mdpHash && { mdp: mdpHash }),
        },
        select: {
            id: true,
            nom: true,
            email: true,
            role: true,
            salaire: true,
            profession: {
                select: { poste: true}
            }
        }
    });

    return {
        success: true,
        data: result
    }
};

// ─────────────────────────────────────────────
// Désactivation d'un utilisateur
// Nécessite le champ `actif Boolean @default(true)`
// sur le modèle Utilisateur dans schema.prisma
// ─────────────────────────────────────────────

/**
 * Désactive un utilisateur (soft delete) en passant `actif` à false.
 * Le compte est conservé en base mais l'utilisateur ne peut plus se connecter
 * (à coupler avec une vérification dans le middleware d'authentification).
 */
export const deactivateUser = async (id: number, currentUser: CurrentUser) => {
    const existing = await prisma.utilisateur.findUnique({
        where: { id },
        include: { profession: true }
    });

    if (!existing || !existing.profession || existing.profession.idEntreprise !== currentUser.idEntreprise) {
        throw new Error("Utilisateur introuvable ou accès non autorisé.");
    }

    return await prisma.utilisateur.update({
        where: { id },
        data: { actif: false },
        select: { id: true, nom: true, email: true, actif: true }
    });
};

/**
 * Réactive un utilisateur précédemment désactivé.
 */
export const reactivateUser = async (id: number, currentUser: CurrentUser) => {
    const existing = await prisma.utilisateur.findUnique({
        where: { id },
        include: { profession: true }
    });

    if (!existing || !existing.profession || existing.profession.idEntreprise !== currentUser.idEntreprise) {
        throw new Error("Utilisateur introuvable ou accès non autorisé.");
    }

    return await prisma.utilisateur.update({
        where: { id },
        data: { actif: true },
        select: { id: true, nom: true, email: true, actif: true }
    });
};

// ─────────────────────────────────────────────
// Suppression définitive d'un utilisateur
// ─────────────────────────────────────────────

/**
 * Supprime définitivement un utilisateur et toutes ses données liées.
 * ⚠️  Irréversible — à réserver aux admins.
 */
export const deleteUser = async (id: number, currentUser: CurrentUser) => {
    const existing = await prisma.utilisateur.findUnique({
        where: { id },
        include: { profession: true }
    });

    if (!existing || !existing.profession || existing.profession.idEntreprise !== currentUser.idEntreprise) {
        throw new Error("Utilisateur introuvable ou accès non autorisé.");
    }

    // Supprimer les données dépendantes en cascade si non géré par Prisma
    await prisma.utilisateur.delete({ where: { id } });

    return { message: `Utilisateur #${id} supprimé définitivement.` };
};

// ─────────────────────────────────────────────
// Absents / Présents
// ─────────────────────────────────────────────

export const absents = async (currentUser: CurrentUser) => {

    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());

    const employes = await prisma.utilisateur.findMany({
        where: {
            profession: { idEntreprise: currentUser.idEntreprise }
        },
        select: { id: true, nom: true, email: true },
    });

    const personnelEnConge = await prisma.conge.findMany({
        where: {
            utilisateur: {
                profession: { idEntreprise: currentUser.idEntreprise }
            },
            dateFin: { gt: new Date() }
        }
    });

    const pointagesAujourdhui = await prisma.pointage.findMany({
        where: {
            in: { gte: todayStart, lte: todayEnd },
        },
        select: { idUser: true },
    });

    const notAbsentIds = new Set(pointagesAujourdhui.map((p) => p.idUser));
    personnelEnConge.forEach(pec => notAbsentIds.add(pec.id));

    return employes.filter((e) => !notAbsentIds.has(e.id));
};

export const presents = async (currentUser: CurrentUser) => {

    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());

    const pointagesAujourdhui = await prisma.pointage.findMany({
        where: {
            in: { gte: todayStart, lte: todayEnd },
        },
        include: {
            utilisateur: {
                select: {
                    id: true,
                    nom: true,
                    email: true,
                    profession: {
                        select: { poste: true, idEntreprise: true }
                    }
                },
            },
        },
    });

    return pointagesAujourdhui.map((p) => p.utilisateur).filter((u) => {
        return u.profession?.idEntreprise === currentUser.idEntreprise;
    });
};

export const faireConge = async (id: number, data: { debut: Date, fin: Date, type: "FERIE" | "MALADIE" | "SIMPLE" }, user: CurrentUser) => {
    const personnel = await prisma.utilisateur.findUnique({
        where: { id, profession: { idEntreprise: user.idEntreprise } }
    });

    if (!personnel) {
        throw new Error("Utilisateur introuvable.");
    }

    return await prisma.conge.create({
        data: {
            idUser: personnel.id,
            dateDebut: new Date(data.debut),
            dateFin: new Date(data.fin),
            type: data.type
        }
    });
};
import { hash } from "bcrypt";
import { PrismaClient } from "../../generated/prisma/index.js";
// import { env } from "../../index.ts";
import type { CurrentUser, User, UserPost } from "../../interfaces/interfaces.ts";
import { endOfDay, isAfter, startOfDay } from "date-fns";

const prisma: PrismaClient = new PrismaClient()

export const getAllUsers = async (user: CurrentUser): Promise<User[]> => {
    return await prisma.utilisateur.findMany({
        select: {
            id: true,
            nom: true,
            email: true,
            role: true,
            profession: {
                select: {
                    poste: true,
                    salaire:true
                }
            },
            conges:true
        },
        where: {
            profession: {
                idEntreprise: user.idEntreprise
            }
        },
        orderBy: { nom: 'asc' }
    })
}

export const getUserById = async (id: number, user:CurrentUser): Promise<User> => {
    return await prisma.utilisateur.findUniqueOrThrow({
        where: { id,profession:{idEntreprise:user.idEntreprise} },
        select: {
            nom: true,
            email: true,
            cnaps:true,
            numeroCnaps:true,
            profession:true,
            activities:true,
            cin:true,
            dateEmbauche:true,
            boolcnaps:true
        }
    });
}

/**export const createNewUser = async (newUser: UserPost): Promise<User> => {

    const matricule = `M${Math.random()*1000}P${newUser.idProfession}`

    return await prisma.utilisateur.create({
        data: {
            nom: newUser.nom,
            email: newUser.email,
            mdp: await hash(newUser.mdp, 12),
            idProfession: newUser.idProfession,
            role: newUser.role,
            matricule
        },
        select: {
            nom: true,
            email: true,
            profession: {
                select: {
                    poste: true,
                    entreprise: {
                        select: {
                            nom: true
                        }
                    }
                }
            }
        }
    })
}*/

/**
 * Liste les employés ABSENTS aujourd'hui
 */
export const absents = async (currentUser: CurrentUser) => {

    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());

    // Récupérer tous les utilisateurs de l'entreprise
    const employes = await prisma.utilisateur.findMany({
        where: {
            profession: {
                idEntreprise: currentUser.idEntreprise
            }
        },
        select: {
            id: true,
            nom: true,
            email: true
        },
    });

    const personnelEnConge = await prisma.conge.findMany({
        where:{
            utilisateur:{
                profession:{
                    idEntreprise: currentUser.idEntreprise
                }
            },
            dateFin:{
                gt: new Date()
            }
        }
    })

    // Récupérer les pointages d'aujourd'hui
    const pointagesAujourdhui = await prisma.pointage.findMany({
        where: {
            in: {
                gte: todayStart,
                lte: todayEnd
            },
        },
        select: {
            idUser: true
        },
    });

    const notAbsentIds = new Set(pointagesAujourdhui.map((p) => p.idUser));

    // Ne pas inclure les personnels en congé dans les absents.
    personnelEnConge.map(pec=>{
        notAbsentIds.add(pec.id)
    })

    return employes.filter((e) => !notAbsentIds.has(e.id));
};

/**
 * Liste les employés PRÉSENTS aujourd'hui
 */
export const presents = async (currentUser: CurrentUser) => {

    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());

    const pointagesAujourdhui = await prisma.pointage.findMany({
        where: {
            in: {
                gte: todayStart,
                lte: todayEnd
            },
        },
        include: {
            utilisateur: {
                select: {
                    id: true,
                    nom: true,
                    email: true,
                    profession: {
                        select: {
                            poste: true,
                            idEntreprise: true
                        }
                    }
                },
            },
        },
    });

    // Filtrer par entreprise
    return pointagesAujourdhui.map((p) => p.utilisateur).filter((u) => {
        return u.profession?.idEntreprise === currentUser.idEntreprise;
    });
};


export const faireConge = async (id:number,data:{debut:Date,fin:Date,type:"FERIE"|"MALADIE"|"SIMPLE"},user:CurrentUser)=>{
    const personnel = await prisma.utilisateur.findUnique({
        where:{id,profession:{idEntreprise:user.idEntreprise}}
    })

    if(!personnel){
        throw new Error("Utilisateur introuvable.")
    }else{
        const conge = await prisma.conge.create({
            data:{
                idUser:personnel.id,
                dateDebut: new Date(data.debut),
                dateFin: new Date(data.fin),
                type: data.type
            }
        })

        return conge
    }

}
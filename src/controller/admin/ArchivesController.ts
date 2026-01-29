import { PrismaClient, type Commande, type Facture, type Produit, type Profession, type Transaction, type Utilisateur } from "../../generated/prisma/index.js";
import type { CommandeEtFacture, CurrentUser } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma: PrismaClient = new PrismaClient()

export default class ArchivesController {
    static async list(user: CurrentUser) {
        return await prisma.archives.findMany({
            where: {
                activite: {
                    user: {
                        profession: {
                            idEntreprise: user.idEntreprise
                        }
                    }
                }
            }
        })
    }

    static async restore(idArchive: number, user: CurrentUser) {

        const archive = await prisma.archives.findUnique({
            where: {
                id: idArchive
            }
        })

        let restoredData: CommandeEtFacture | Produit | Profession | Transaction | Utilisateur

        switch (archive?.dataType) {
            case ("COMMAND"): {
                const { commande, facture } = JSON.parse(archive.data) as CommandeEtFacture

                const { idClient, idProduit, quantite, valide, datePaiement, typePaiement, reference } = commande
                const { idCommande, retard, payed, numero } = facture

                const restoredCommande = await prisma.commande.create({
                    data: {
                        idClient,
                        idProduit,
                        quantite,
                        valide,
                        datePaiement,
                        typePaiement,
                        reference
                    }
                })
                const restoredFacture = await prisma.facture.create({
                    data: {
                        idCommande,
                        payed,
                        datePaiement: facture.datePaiement,
                        retard,
                        numero
                    }
                })

                restoredData = {
                    commande: restoredCommande,
                    facture: restoredFacture
                }
                this.activitySaver("commande", user.userId, archive.data)
                return restoredData
            }
            case ("PRODUCT"): {
                const { nom, numero, quantite, idEntreprise, prixAchat, prixVente, type } = JSON.parse(archive.data) as Produit
                restoredData = await prisma.produit.create({
                    data: {
                        nom,
                        numero,
                        quantite,
                        idEntreprise,
                        prixAchat,
                        prixVente,
                        type
                    }
                })
                this.activitySaver("produit", user.userId, archive.data)
                return restoredData
            }
            case ("PROFESSION"): {
                const { salaire, poste, idEntreprise, reference } = JSON.parse(archive.data) as Profession
                restoredData = await prisma.profession.create({
                    data: { salaire, poste, idEntreprise, reference }
                })
                this.activitySaver("profession", user.userId, archive.data)
                return restoredData
            }
            case ("TRANSACTION"): {
                const { produitId, type, prixUnitaire, quantite, ref, date } = JSON.parse(archive.data) as Transaction
                restoredData = await prisma.transaction.create({
                    data: { produitId, type, prixUnitaire, quantite, ref, date }
                })
                this.activitySaver("transaction", user.userId, archive.data)
                return restoredData
            }
            case ("USER"): {
                const {
                    nom,
                    email,
                    matricule,
                    mdp,
                    idProfession,
                    role,
                    cin,
                    sexe,
                    situation,
                    enfants,
                    avatar,
                    boolcnaps,
                    numeroCnaps,
                    dateEmbauche
                } = JSON.parse(archive.data) as Utilisateur
                restoredData = await prisma.utilisateur.create({
                    data: {
                        nom,
                        email,
                        matricule,
                        mdp,
                        idProfession,
                        role,
                        cin,
                        sexe,
                        situation,
                        enfants,
                        avatar,
                        boolcnaps,
                        numeroCnaps,
                        dateEmbauche
                    }
                })
                this.activitySaver("utilisateur", user.userId, archive.data)
                return restoredData
            }
        }

    }

    static async activitySaver(context: string, id: number, data: any) {
        saveActivity({
            idUser: id,
            action: JSON.stringify({ type: `Restauration de ${context}`, data })
        })
    }
}
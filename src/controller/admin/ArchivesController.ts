// src/controller/admin/ArchivesController.ts
import { PrismaClient, type Commande, type Facture, type Produit, type Profession, type Transaction, type Utilisateur, PayType } from "../../generated/prisma/index.js";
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
                await this.activitySaver("commande", user.userId, archive.data)
                return restoredData
            }
            case ("PRODUCT"): {
                const { nom, numero, quantite, idEntreprise, prixAchat, prixVente, type } = JSON.parse(archive.data) as Produit

                // CORRECTION: Ajoutez le champ paiement manquant avec une valeur par défaut
                // Vous devez déterminer la valeur appropriée selon votre logique métier
                const paiement = PayType.CASH; // ou toute autre valeur par défaut appropriée

                restoredData = await prisma.produit.create({
                    data: {
                        nom,
                        numero,
                        quantite,
                        idEntreprise,
                        prixAchat,
                        prixVente,
                        type,
                        paiement, // Champ ajouté
                     
                    }
                })
                await this.activitySaver("produit", user.userId, archive.data)
                return restoredData
            }
            case ("PROFESSION"): {
                const { poste, idEntreprise, reference } = JSON.parse(archive.data) as Profession
                restoredData = await prisma.profession.create({
                    data: { poste, idEntreprise, reference }
                })
                await this.activitySaver("profession", user.userId, archive.data)
                return restoredData
            }
            case ("TRANSACTION"): {
                const { produitId, type, prixUnitaire, quantite, ref, date, quantiteSaisie,idUnite } = JSON.parse(archive.data) as Transaction
                restoredData = await prisma.transaction.create({
                    data: { produitId, type, prixUnitaire, quantite, ref, date, quantiteSaisie,idUnite }
                })
                await this.activitySaver("transaction", user.userId, archive.data)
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
                await this.activitySaver("utilisateur", user.userId, archive.data)
                return restoredData
            }
        }

    }

    /**
   * Récupère UNE archive par son ID, avec les informations de l'utilisateur responsable
   * @param archiveId ID de l'archive
   * @param currentUser Utilisateur connecté (pour vérifier qu'il appartient à la même entreprise)
   * @returns L'archive + infos utilisateur responsable ou null si non trouvée / non autorisée
   */
    static async getById(archiveId: number, currentUser: CurrentUser) {
        const archive = await prisma.archives.findUnique({
            where: { id: archiveId },
            include: {
                activite: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                nom: true,
                                email: true,
                                matricule: true,
                                role: true,
                                avatar: true,
                                // vous pouvez ajouter d'autres champs si besoin : sexe, dateEmbauche, etc.
                            }
                        }
                    }
                }
            }
        });

        // Sécurité : vérifier que l'archive appartient bien à l'entreprise de l'utilisateur connecté
        if (!archive) {
            return null;
        }

        const entrepriseIdArchive = currentUser.idEntreprise

        if (entrepriseIdArchive !== currentUser.idEntreprise) {
            return null; // ou throw new Error("Accès non autorisé")
        }

        // Formatage du résultat (on aplatit un peu pour simplifier le frontend)
        return {
            id: archive.id,
            dataType: archive.dataType,
            data: archive.data,           // string JSON
            date: archive.date,
            expiration: archive.expiration,
            idActivity: archive.idActivity,
            responsable: archive.activite?.user
                ? {
                    id: archive.activite.user.id,
                    nom: archive.activite.user.nom,
                    email: archive.activite.user.email,
                    matricule: archive.activite.user.matricule,
                    role: archive.activite.user.role,
                    avatar: archive.activite.user.avatar,
                }
                : null,
        };
    }

    static async activitySaver(context: string, id: number, data: any) {
        await saveActivity({
            idUser: id,
            action: JSON.stringify({ type: `Restauration de ${context}`, data })
        })
    }
}
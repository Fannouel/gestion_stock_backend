import { type DemandeCompte, type StatutDemande } from '../../generated/prisma/index.js';
import type {
    DemandeComptePost,
    DemandeListQuery,
    TraiterDemandePayload,
} from '../../interfaces/interfaces.ts';
import { sendAccountCreatedMail, sendDemandeRejeteeMail } from '../../utils/Mail/Mailer.ts';
import AuthController from '../Auth/AuthController.ts';
import EntrepriseController from './EntrepriseController.ts';
import bcrypt from "bcrypt"
import { prisma } from '../../lib/prisma.ts';

// ─── Génère une référence unique ────────────────────────────
function generateReference(): string {
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `DEM-${date}-${rand}`;
}

// ─── 1. Soumettre une demande (public) ──────────────────────
// ─── 1. Soumettre une demande (public) ──────────────────────
export async function soumettreDemandeCompte(data: DemandeComptePost): Promise<{ success: boolean; data?: DemandeCompte; message?: string }> {
    // Vérification : pas de doublon sur emailEntreprise ou emailGerant en attente
    const existante = await prisma.demandeCompte.findFirst({
        where: {
            OR: [
                { emailEntreprise: data.emailEntreprise },
                { emailGerant: data.emailGerant },
            ],
            statut: { in: ['EN_ATTENTE', 'EN_COURS'] },
        },
    });

    if (existante) {
        return {
            success: false,
            message: 'Une demande est déjà en cours pour cet email. Référence : ' + existante.reference
        };
    }

    console.log(data);
    
    // Construction de l'objet data de base
    const createData: any = {
        reference: generateReference(),
        nomEntreprise: data.nomEntreprise,
        emailEntreprise: data.emailEntreprise,
        activite: data.activite,
        nomGerant: data.nomGerant,
        emailGerant: data.emailGerant,
        infoperso: data.infoperso ?? false,
    };

    // Si infoperso est true, ajouter tous les champs supplémentaires
    if (data.infoperso) {
        createData.posteGerant = data.posteGerant;
        createData.salaireGerant = Number(data.salaireGerant);
        createData.sexe = data.sexe as any;
        createData.situation = data.situation as any;
        createData.dateEmbauche = new Date(data.dateEmbauche!);
        createData.enfants = Number(data.enfants) ?? 0;

        const existedCIN = await prisma.utilisateur.findFirst({where:{cin:data.cin!}})
        if(!existedCIN){
            createData.cin = data.cin;
        }else{
            return {
                success: false,
                message: "Veuillez CIN que vous avez saisi."
            }
        }

    }
    
    if(data.activationCnaps){
        createData.activationCnaps = data.activationCnaps ?? false;
        createData.numCnaps = data.numCnaps ?? null;
        createData.montantPersonnel = data.montantPersonnel ? Number(data.montantPersonnel) : null;
        createData.montantEntreprise = data.montantEntreprise ? Number(data.montantEntreprise) : null;
    }
    
    if(data.activationIRSA){
        createData.activationIRSA = data.activationIRSA ?? false;
        createData.montantIrsa = data.montantIrsa ? Number(data.montantIrsa) : null;    
    }
    // Si infoperso est false, ne pas inclure ces champs
    // Ils resteront null/undefined et la base de données mettra null par défaut
    const demande = await prisma.demandeCompte.create({
        data: createData,
    });

    return {
        success: true,
        data: demande
    };
}

// ─── 2. Lister les demandes (back-office) ───────────────────
export async function listerDemandes(query: DemandeListQuery) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = query.statut ? { statut: query.statut } : {};

    const [total, demandes] = await Promise.all([
        prisma.demandeCompte.count({ where }),
        prisma.demandeCompte.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
        }),
    ]);

    return {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        demandes,
    };
}

// ─── 3. Récupérer une demande par ID (back-office) ──────────
export async function getDemande(id: number) {
    const demande = await prisma.demandeCompte.findUnique({ where: { id } });
    if (!demande) throw new Error('Demande introuvable');
    return demande;
}

// ─── 4. Traiter une demande (back-office) ───────────────────
export async function traiterDemande(
    id: number,
    payload: TraiterDemandePayload,
    adminId: number
) {
    try {
        // Récupération de la demande
        const demande = await prisma.demandeCompte.findUnique({ where: { id } });
        
        if (!demande) {
            throw new Error("Demande introuvable.");
        }

        // Vérification si déjà traitée définitivement
        if (demande.statut === 'APPROUVE' || demande.statut === 'REJETE') {
            throw new Error("Cette demande a déjà été traitée définitivement.");
        }

        // Si on passe à EN_COURS, simple mise à jour
        if (payload.statut === 'EN_COURS') {
            const updated = await prisma.demandeCompte.update({
                where: { id },
                data: {
                    statut: payload.statut,
                    noteInterne: payload.noteInterne ?? null,
                    traiteParId: adminId,
                },
            });
            return updated;
        }

        // Pour APPROUVE ou REJETE, on utilise une transaction
        const result = await prisma.$transaction(async (tx) => {
            // 1. Mettre à jour la demande
            const updatedDemande = await tx.demandeCompte.update({
                where: { id },
                data: {
                    statut: payload.statut,
                    motifRejet: payload.motifRejet ?? null,
                    noteInterne: payload.noteInterne ?? null,
                    traiteParId: adminId,
                    traiteLe: new Date(),
                },
            });

            // 2. Si APPROUVE : créer le compte et tout ce qui va avec
            if (payload.statut === 'APPROUVE') {
                // Vérifier si l'email entreprise existe déjà
                const existingCompany = await tx.entreprise.findUnique({
                    where: { email: demande.emailEntreprise }
                });

                if (existingCompany) {
                    throw new Error("Un compte entreprise existe déjà avec cet email.");
                }

                // Vérifier si l'email gérant existe déjà
                const existingAdmin = await tx.utilisateur.findUnique({
                    where: { email: demande.emailGerant }
                });

                if (existingAdmin) {
                    throw new Error("Un compte utilisateur existe déjà avec cet email.");
                }

                // Créer l'entreprise et son compte
                const ref = `ENT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
                const entreprise = await tx.entreprise.create({
                    data: {
                        email: demande.emailEntreprise,
                        nom: demande.nomEntreprise,
                        activite: demande.activite,
                        ref,
                        idCompte: 0
                    }
                });
                
                const compteEntreprise = await prisma.compte.create({
                    data: {
                        idEntreprise: entreprise.id,
                        montant: 0
                    }
                });
                
                await prisma.entreprise.update({
                    data: { idCompte: compteEntreprise.id },
                    where: { id: entreprise.id }
                });
                
                // Créer la profession (avec ou sans posteGerant)
                const professionRef = `TR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
                const profession = await tx.profession.create({
                    data: {
                        poste: demande.posteGerant ?? "Gérant", // Valeur par défaut si null
                        idEntreprise: entreprise.id,
                        reference: professionRef
                    }
                });

                // Créer le compte admin avec des valeurs par défaut si infoperso est false
                const hashedPassword = await bcrypt.hash(payload.passwordTemporaire!, 10);
                
                const adminUserData: any = {
                    nom: demande.nomGerant,
                    email: demande.emailGerant,
                    mdp: hashedPassword,
                    idProfession: profession.id,
                    role: "ADMIN",
                    infoPersoEnable: demande.infoperso ?? false,
                };

                // Ajouter les champs optionnels seulement s'ils existent (quand infoperso est true)
                if (demande.infoperso) {
                    adminUserData.sexe = demande.sexe;
                    adminUserData.situation = demande.situation;
                    adminUserData.dateEmbauche = demande.dateEmbauche;
                    adminUserData.enfants = demande.enfants ?? 0;
                    adminUserData.cin = demande.cin;
                    adminUserData.salaire = demande.salaireGerant;
                } else {
                    // Valeurs par défaut quand infoperso est false
                    adminUserData.enfants = 0;
                    adminUserData.salaire = null;
                }
                
                // Générer un matricule pour l'admin
                const matricule = `ADM${Date.now().toString().substring(7)}`;
                adminUserData.matricule = matricule;

                const adminUser = await tx.utilisateur.create({
                    data: adminUserData
                });

                // Gérer CNAPS si activé ET que infoperso est true
                if (demande.infoperso && demande.activationCnaps && demande.montantPersonnel && demande.montantEntreprise) {
                    await tx.cnaps.create({
                        data: {
                            idUser: adminUser.id,
                            numeroCnaps: demande.numCnaps!,
                            montantEmploye: demande.montantPersonnel,
                            montantEmployeur: demande.montantEntreprise,
                        }
                    });
                }

                // Gérer IRSA si activé ET que infoperso est true
                if (demande.infoperso && demande.activationIRSA && demande.montantIrsa) {
                    await tx.irsa.create({
                        data: {
                            idUser: adminUser.id,
                            montant: demande.montantIrsa,
                        }
                    });
                }

                // Envoi de l'email (asynchrone)
                sendAccountCreatedMail({
                    to: demande.emailGerant,
                    nom: demande.nomGerant,
                    nomEntreprise: demande.nomEntreprise,
                    emailConnexion: demande.emailGerant,
                    passwordTemporaire: payload.passwordTemporaire!,
                    reference: demande.reference,
                }).catch(error => {
                    console.log("Erreur envoi email confirmation:", error);
                });
            }

            // 3. Si REJETE : envoyer l'email de rejet
            if (payload.statut === 'REJETE') {
                if (!payload.motifRejet) {
                    throw new Error("Le motif de rejet est obligatoire.");
                }
                
                // Envoi de l'email (asynchrone)
                sendDemandeRejeteeMail({
                    to: demande.emailGerant,
                    nom: demande.nomGerant,
                    nomEntreprise: demande.nomEntreprise,
                    motif: payload.motifRejet,
                    reference: demande.reference,
                }).catch(error => {
                    console.error("Erreur envoi email rejet:", error);
                });
            }

            return updatedDemande;
        });

        return result;
        
    } catch (error: any) {
        throw new Error(error.message);
    }
}
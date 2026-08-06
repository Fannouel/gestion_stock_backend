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

// ─── 1. Inscription directe (création immédiate sans validation admin) ──────
export async function soumettreDemandeCompte(data: DemandeComptePost): Promise<{ success: boolean; message?: string }> {
    console.log(`[register] START email=${data.emailGerant} entreprise=${data.nomEntreprise}`);

    // Vérification doublons
    const existingUser = await prisma.utilisateur.findUnique({ where: { email: data.emailGerant } });
    if (existingUser) {
        return { success: false, message: 'Un compte existe déjà avec cet email.' };
    }

    const existingEntreprise = await prisma.entreprise.findUnique({ where: { email: data.emailEntreprise } });
    if (existingEntreprise) {
        return { success: false, message: 'Une entreprise existe déjà avec cet email.' };
    }

    if (data.infoperso && data.cin) {
        const existingCin = await prisma.utilisateur.findFirst({ where: { cin: data.cin } });
        if (existingCin) {
            return { success: false, message: 'Ce numéro CIN est déjà associé à un compte.' };
        }
    }

    // Consentement obligatoire — filet de sécurité en plus de la validation middleware
    if (!data.acceptPolitique || !data.acceptCGU) {
        return { success: false, message: 'Vous devez accepter la Politique de Confidentialité et les CGU.' };
    }

    const hashedPassword = await bcrypt.hash(data.mdp, 12);
    console.log(`[register] password hashed`);

    const result = await prisma.$transaction(async (tx) => {
        // 1. Créer l'entreprise (+ infos de contact et complémentaires)
        const ref = `ENT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const entreprise = await tx.entreprise.create({
            data: {
                email: data.emailEntreprise,
                nom: data.nomEntreprise,
                activite: data.activite,
                ref,
                idCompte: 0,
                telephone: data.telephone ?? null,
                adresse: data.adresse ?? null,
                logo: data.logo ?? null,
                nif: data.nif ?? null,
                stat: data.stat ?? null,
                rc: data.rc ?? null,
                siteWeb: data.siteWeb ?? null,
                description: data.description ?? null,
                reseauxSociaux: data.reseauxSociaux ?? null,
            }
        });
        console.log(`[register] entreprise created id=${entreprise.id}`);

        // 2. Créer le compte entreprise
        const compte = await tx.compte.create({ data: { idEntreprise: entreprise.id, montant: 0 } });
        await tx.entreprise.update({ where: { id: entreprise.id }, data: { idCompte: compte.id } });

        // 3. Créer la profession
        const profRef = `TR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const profession = await tx.profession.create({
            data: { poste: data.posteGerant ?? 'Gérant', idEntreprise: entreprise.id, reference: profRef }
        });
        console.log(`[register] profession created id=${profession.id}`);

        // 4. Créer l'utilisateur admin
        const matricule = `ADM${Date.now().toString().substring(7)}`;
        const userData: any = {
            nom: data.nomGerant,
            email: data.emailGerant,
            mdp: hashedPassword,
            role: 'ADMIN',
            matricule,
            idProfession: profession.id,
            infoPersoEnable: data.infoperso ?? false,
            enfants: 0,
            avatar: data.photoProfil ?? undefined, // undefined → garde la valeur par défaut du schéma
            acceptPolitique: data.acceptPolitique,
            acceptCGU: data.acceptCGU,
            consentementDate: new Date(),
        };

        if (data.infoperso) {
            userData.sexe = data.sexe;
            userData.situation = data.situation;
            userData.dateEmbauche = data.dateEmbauche ? new Date(data.dateEmbauche) : null;
            userData.enfants = Number(data.enfants) ?? 0;
            userData.cin = data.cin ?? null;
            userData.salaire = data.salaireGerant ? Number(data.salaireGerant) : null;
            userData.boolcnaps = data.activationCnaps ?? false;
            userData.irsabool = data.activationIRSA ?? false;
        } else if (data.salaireGerant) {
            // Le salaire du gérant peut être renseigné même sans infoperso
            // (c'est un champ professionnel facultatif, pas une info personnelle)
            userData.salaire = Number(data.salaireGerant);
        }

        const user = await tx.utilisateur.create({ data: userData });
        console.log(`[register] user created id=${user.id} email=${user.email}`);

        // 5. CNAPS (optionnel)
        if (data.activationCnaps && data.numCnaps && data.montantPersonnel && data.montantEntreprise) {
            await tx.cnaps.create({
                data: { idUser: user.id, numeroCnaps: data.numCnaps, montantEmploye: data.montantPersonnel, montantEmployeur: data.montantEntreprise }
            });
            console.log(`[register] CNAPS created`);
        }

        // 6. IRSA (optionnel)
        if (data.activationIRSA && data.montantIrsa) {
            await tx.irsa.create({ data: { idUser: user.id, montant: data.montantIrsa } });
            console.log(`[register] IRSA created`);
        }

        return user;
    });

    console.log(`[register] DONE id=${result.id}`);
    return { success: true, message: 'Compte créé avec succès. Vous pouvez maintenant vous connecter.' };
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
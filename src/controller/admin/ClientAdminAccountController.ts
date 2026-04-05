import { PrismaClient, type DemandeCompte, type StatutDemande } from '../../generated/prisma/index.js';
import type {
    DemandeComptePost,
    DemandeListQuery,
    TraiterDemandePayload,
} from '../../interfaces/interfaces.ts';
import { sendAccountCreatedMail, sendDemandeRejeteeMail } from '../../utils/Mail/Mailer.ts';
import AuthController from '../Auth/AuthController.ts';
import EntrepriseController from './EntrepriseController.ts';

const prisma = new PrismaClient();

// ─── Génère une référence unique ────────────────────────────
function generateReference(): string {
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `DEM-${date}-${rand}`;
}

// ─── 1. Soumettre une demande (public) ──────────────────────
export async function soumettreDemandeCompte(data: DemandeComptePost):Promise<{ success: boolean; data?: DemandeCompte; message?: string }> {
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
        }
    }

    console.log(data)
    const demande = await prisma.demandeCompte.create({
        data: {
            reference: generateReference(),
            nomEntreprise: data.nomEntreprise,
            emailEntreprise: data.emailEntreprise,
            activite: data.activite,
            posteGerant: data.posteGerant,
            salaireGerant: Number(data.salaireGerant),
            nomGerant: data.nomGerant,
            emailGerant: data.emailGerant,
            sexe: data.sexe as any,
            situation: data.situation as any,
            dateEmbauche: new Date(data.dateEmbauche),
            enfants: Number(data.enfants) ?? 0,
            cin: data.cin,
            activationCnaps: data.activationCnaps ?? false,
            numCnaps: data.numCnaps ?? null,
            montantPersonnel: Number(data.montantPersonnel) ?? null, 
            montantEntreprise: Number(data.montantEntreprise) ?? null,
            activationIRSA: data.activationIRSA ?? false,
            montantIrsa: Number(data.montantIrsa) ?? null,
        },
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
    const demande = await prisma.demandeCompte.findUnique({ where: { id } });
    if (!demande) {
        return {
            success: false,
            message: "Demande introuvable."
        }
    };

    if (demande.statut === 'APPROUVE' || demande.statut === 'REJETE') {
        return {
            success: false,
            message: "Cette demande a déjà été traitée."
        }
    }

    // ── Mise à jour du statut ─────────────────────────────────
    const updated = await prisma.demandeCompte.update({
        where: { id },
        data: {
            statut: payload.statut as StatutDemande,
            motifRejet: payload.motifRejet ?? null,
            noteInterne: payload.noteInterne ?? null,
            traiteParId: adminId,
            traiteLe: payload.statut !== 'EN_COURS' ? new Date() : null,
        },
    });

    // ── Si APPROUVE : créer le compte et envoyer le mail ─────
    if (payload.statut === 'APPROUVE') {

        const existingCompany = await prisma.entreprise.findUnique({
            where: { email: demande.emailEntreprise }
        });

        if (existingCompany) {
            return {
                success: false,
                message: "Email déjà existant."
            }
        }

        const ref = `ENT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

        const entreprise = await EntrepriseController.add({
            email: demande.emailEntreprise,
            nom: demande.nomEntreprise,
            activite: demande.activite,
            ref
        });

        const reference = `TR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const profession = await prisma.profession.create({
            data: {
                poste: demande.posteGerant,
                idEntreprise: entreprise.data!.id,
                reference
            }
        })

        const clientAdminAccount = await AuthController.register({
            nom: demande.nomGerant,
            email: demande.emailGerant,
            password: payload.passwordTemporaire!, // mot de passe temporaire
            sexe: demande.sexe,
            situation: demande.situation,
            dateEmbauche: demande.dateEmbauche,
            enfants: demande.enfants,
            cin: demande.cin,
            idProfession: profession.id,
            cnapsbool: demande.activationCnaps,
            numCnaps: demande.numCnaps!,
            montantPersonnel: demande.montantPersonnel!,
            montantEntreprise: demande.montantEntreprise!,
            irsabool: demande.activationIRSA,
            montantIrsa: demande.montantIrsa!,
            role: "ADMIN",
            salaire: demande.salaireGerant
        })

        // Envoi du mail de confirmation
        await sendAccountCreatedMail({
            to: demande.emailGerant,
            nom: demande.nomGerant,
            nomEntreprise: demande.nomEntreprise,
            emailConnexion: demande.emailGerant,
            passwordTemporaire: payload.passwordTemporaire!,
            reference: demande.reference,
        });
    }

    // ── Si REJETE : envoyer le mail de rejet ─────────────────
    if (payload.statut === 'REJETE') {
        await sendDemandeRejeteeMail({
            to: demande.emailGerant,
            nom: demande.nomGerant,
            nomEntreprise: demande.nomEntreprise,
            motif: payload.motifRejet!,
            reference: demande.reference,
        });
    }

    return updated;
}
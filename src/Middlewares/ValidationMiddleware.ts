import type { Request, Response, NextFunction } from 'express';
import type { TraiterDemandePayload } from '../interfaces/interfaces.ts';
import type { NormalizedFiles } from '../Middlewares/uploadMiddleware.ts';
 
// Type étendu pour Express Request
declare global {
    namespace Express {
        interface Request {
            demandeCompte?: {
                // Obligatoires
                nomComplet: string;
                telephone: string;
                email: string;
                password: string;
                activite: string;
                adresse: string;
 
                // Facultatifs
                logo?: string | undefined;        // chemin du fichier stocké
                photoProfil?: string | undefined; // chemin du fichier stocké
                nif?: string | undefined;
                stat?: string | undefined;
                rc?: string | undefined;
                siteWeb?: string | undefined;
                description?: string | undefined;
                reseauxSociaux?: string | undefined;
                posteGerant?: string | undefined;
                salaireGerant?: number | undefined;
                enfants?: number | undefined;
 
                activationCnaps: boolean;
                numCnaps?: string | undefined;
                montantPersonnel?: number | undefined;
                montantEntreprise?: number | undefined;
                activationIRSA: boolean;
                montantIrsa?: number | undefined;
 
                // Consentement
                acceptPolitique: boolean;
                acceptCGU: boolean;
            };
        }
    }
}
 
// Helpers — FormData envoie tout en string, il faut donc reconvertir
const toBool = (v: unknown): boolean => v === true || v === 'true';
const toNumber = (v: unknown): number | undefined => {
    if (v === undefined || v === null || v === '') return undefined;
    const n = Number(v);
    return Number.isNaN(n) ? undefined : n;
};
 
export const validateRegister = (req: Request, res: Response, next: NextFunction): void => {
    const body = req.body as Record<string, string>;
    const files = req.files as NormalizedFiles | undefined;
 
    const errors: string[] = [];
    const emailRegex = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
 
    // ── Champs obligatoires ──────────────────────────────────
    if (!body.nomComplet || body.nomComplet.trim().length < 3) {
        errors.push('Le nom complet / raison sociale doit contenir au moins 3 caractères');
    }
 
    if (!body.telephone || !/^[0-9+\s]{7,15}$/.test(body.telephone.trim())) {
        errors.push('Numéro de téléphone invalide');
    }
 
    if (!body.email || !emailRegex.test(body.email)) {
        errors.push('Email invalide');
    }
 
    if (!body.password || body.password.length < 8) {
        errors.push('Le mot de passe doit contenir au moins 8 caractères');
    } else if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])/.test(body.password)) {
        errors.push('Le mot de passe doit contenir une majuscule, une minuscule et un chiffre');
    }
 
    if (!body.activite) {
        errors.push('Le secteur d\'activité est requis');
    }
 
    if (!body.adresse || !body.adresse.trim()) {
        errors.push('L\'adresse est requise');
    }
 
    // ── Consentement obligatoire ──────────────────────────────
    const acceptPolitique = toBool(body.acceptPolitique);
    const acceptCGU = toBool(body.acceptCGU);
 
    if (!acceptPolitique) {
        errors.push('Vous devez accepter la Politique de Confidentialité');
    }
    if (!acceptCGU) {
        errors.push('Vous devez accepter les Conditions Générales d\'Utilisation');
    }
 
    // ── Champs facultatifs : validés seulement s'ils sont renseignés ──
    if (body.siteWeb && !/^https?:\/\/.+/i.test(body.siteWeb.trim())) {
        errors.push('L\'URL du site web doit commencer par http:// ou https://');
    }
 
    const activationCnaps = toBool(body.activationCnaps);
    const montantPersonnel = toNumber(body.montantPersonnel);
    const montantEntreprise = toNumber(body.montantEntreprise);
 
    if (activationCnaps) {
        if (!body.numCnaps || body.numCnaps.trim().length < 5) {
            errors.push('Numéro CNAPS invalide');
        }
        if (montantPersonnel !== undefined && montantPersonnel < 0) {
            errors.push('Le montant personnel ne peut pas être négatif');
        }
        if (montantEntreprise !== undefined && montantEntreprise < 0) {
            errors.push('Le montant entreprise ne peut pas être négatif');
        }
    }
 
    const activationIRSA = toBool(body.activationIRSA);
    const montantIrsa = toNumber(body.montantIrsa);
 
    if (activationIRSA) {
        if (montantIrsa === undefined || montantIrsa <= 0) {
            errors.push('Le montant IRSA doit être supérieur à 0');
        }
    }
 
    if (errors.length > 0) {
        res.status(400).json({
            success: false,
            message: 'Erreur de validation',
            errors
        });
        return;
    }
 
    req.demandeCompte = {
        nomComplet: body.nomComplet!.trim(),
        telephone: body.telephone!.trim(),
        email: body.email!,
        password: body.password!,
        activite: body.activite!,
        adresse: body.adresse!.trim(),
 
        logo: files?.logo?.[0]?.path,
        photoProfil: files?.photoProfil?.[0]?.path,
        nif: body.nif || undefined,
        stat: body.stat || undefined,
        rc: body.rc || undefined,
        siteWeb: body.siteWeb || undefined,
        description: body.description || undefined,
        reseauxSociaux: body.reseauxSociaux || undefined,
        posteGerant: body.posteGerant || undefined,
        salaireGerant: toNumber(body.salaireGerant),
        enfants: toNumber(body.enfants),
 
        activationCnaps,
        numCnaps: body.numCnaps || undefined,
        montantPersonnel,
        montantEntreprise,
        activationIRSA,
        montantIrsa,
 
        acceptPolitique,
        acceptCGU
    };
 
    next();
};
 
export const validateLogin = (req: Request, res: Response, next: NextFunction): void => {
    const { email, password } = req.body;
    const errors: string[] = [];
 
    const emailRegex = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
        errors.push('Email invalide');
    }
 
    if (!password || password.length < 8) {
        errors.push('Mot de passe invalide');
    }
 
    if (errors.length > 0) {
        res.status(400).json({
            success: false,
            message: 'Erreur de validation',
            errors
        });
        return;
    }
 
    next();
};
 
// ─── Validation du traitement back-office ───────────────────
export const validateTraiterDemande = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const body = req.body as TraiterDemandePayload;
  const errors: string[] = [];
 
  const statutsValides = ['EN_COURS', 'APPROUVE', 'REJETE'];
  if (!body.statut || !statutsValides.includes(body.statut))
    errors.push("Le statut doit être EN_COURS, APPROUVE ou REJETE");
 
  if (body.statut === 'REJETE' && (!body.motifRejet || body.motifRejet.trim().length < 5))
    errors.push("Un motif de rejet est obligatoire (min 5 caractères)");
 
  if (body.statut === 'APPROUVE' && (!body.passwordTemporaire || body.passwordTemporaire.length < 8))
    errors.push("Un mot de passe temporaire est requis pour l'approbation (min 8 caractères)");
 
  if (errors.length > 0) {
    res.status(400).json({ success: false, message: 'Erreur de validation', errors });
    return;
  }
 
  next();
};
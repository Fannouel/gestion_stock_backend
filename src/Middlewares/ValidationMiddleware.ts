import type { Request, Response, NextFunction } from 'express';
import type { RegisterRequest, TraiterDemandePayload } from '../interfaces/interfaces.ts';

// Type étendu pour Express Request
declare global {
    namespace Express {
        interface Request {
            demandeCompte?: {
                nom_entreprise: string;
                email_entreprise: string;
                activite: string;
                nom: string;
                email: string;
                password: string;
                sexe: 'HOMME' | 'FEMME';
                situation: 'CELIBATAIRE' | 'MARIE' | 'DIVORCE' | 'VEUF';
                dateEmbauche: Date;
                enfants: number;
                cin: string;
                salaire: number; // Nouveau champ salaire
                activationCnaps: boolean;
                numCnaps?: string;
                montantPersonnel?: number;
                montantEntreprise?: number;
                activationIRSA: boolean;
                montantIrsa?: number;
                posteGerant: string;
                salaireGerant: number;
            };
        }
    }
}

export const validateRegister = (req: Request, res: Response, next: NextFunction): void => {
    const { company, owner, profession } = req.body as RegisterRequest;
    const errors: string[] = [];

    // Validation entreprise
    if (!company?.nom_entreprise || company.nom_entreprise.length < 3) {
        errors.push('Le nom de l\'entreprise doit contenir au moins 3 caractères');
    }

    const emailRegex = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
    if (!company?.email_entreprise || !emailRegex.test(company.email_entreprise)) {
        errors.push('Email professionnel invalide');
    }

    if (!company?.activite) {
        errors.push('Le secteur d\'activité est requis');
    }

    // Validation propriétaire
    if (!owner?.nom || owner.nom.length < 3) {
        errors.push('Le nom complet doit contenir au moins 3 caractères');
    }

    if (!owner?.email || !emailRegex.test(owner.email)) {
        errors.push('Email invalide');
    }

    if (!owner?.password || owner.password.length < 8) {
        errors.push('Le mot de passe doit contenir au moins 8 caractères');
    } else if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])/.test(owner.password)) {
        errors.push('Le mot de passe doit contenir une majuscule, une minuscule et un chiffre');
    }

    if (!owner?.dateEmbauche) {
        errors.push('La date d\'embauche est requise');
    } else if (new Date(owner.dateEmbauche) > new Date()) {
        errors.push('La date d\'embauche ne peut pas être dans le futur');
    }

    if (!owner?.cin || owner.cin.length < 8) {
        errors.push('Le numéro CIN doit contenir au moins 8 caractères');
    }

    // Validation CNAPS conditionnelle
    if (owner?.activationCnaps) {
        if (!owner.numCnaps || owner.numCnaps.length < 5) {
            errors.push('Numéro CNAPS invalide');
        }
        if (owner.montantPersonnel && owner.montantPersonnel < 0) {
            errors.push('Le montant personnel ne peut pas être négatif');
        }
        if (owner.montantEntreprise && owner.montantEntreprise < 0) {
            errors.push('Le montant entreprise ne peut pas être négatif');
        }
    }

    // Validation IRSA conditionnelle
    if (owner?.activationIRSA) {
        if (!owner.montantIrsa || owner.montantIrsa <= 0) {
            errors.push('Le montant IRSA doit être supérieur à 0');
        }
    }

    profession.posteGerant = profession.posteGerant?.trim();
    if (!profession?.posteGerant || profession.posteGerant.length < 3) {
        errors.push('Le poste du gérant doit contenir au moins 3 caractères');
    }

    if (profession.salaireGerant === undefined || profession.salaireGerant <= 0) {
        errors.push('Le salaire du gérant est requis et doit être supérieur à 0');
    }

    if (errors.length > 0) {
        res.status(400).json({
            success: false,
            message: 'Erreur de validation',
            errors
        });
        return;
    }

    req.demandeCompte = { ...company, ...owner, ...profession };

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
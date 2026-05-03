import { PrismaClient } from "../../generated/prisma/index.js";

const prisma: PrismaClient = new PrismaClient();

/**
 * Calcule la masse salariale totale d'une entreprise.
 *
 * ✅ FIX : on somme les salaires individuels (via utilisateur.salaire si dispo,
 *          sinon fallback sur profession.salaire). L'ancienne formule
 *          (profession.salaire × nb_utilisateurs) ignorait les salaires individuels.
 */
export const calculSalaireOfCompany = async (idCompany: number): Promise<number> => {
  const professions = await prisma.profession.findMany({
    include: {
      utilisateurs: true
    },
    where: { idEntreprise: idCompany }
  });

  let masseSalariale = 0;

  professions.forEach(profession => {
    profession.utilisateurs.forEach(utilisateur => {
      // Si l'utilisateur a un salaire individuel défini, on l'utilise.
      // Sinon on fallback sur le salaire du poste.
      // ⚠️  Adapte "utilisateur.salaire" selon ton schéma Prisma réel.
      const salaire = utilisateur.salaire ?? profession.salaire ?? 0
      masseSalariale += salaire;
    });
  });

  return masseSalariale;
};

/**
 * Calcule les charges CNAPS totales d'une entreprise (part patronale + salariale).
 * À compléter selon ton schéma CnapsCompte.
 */
export const calculCnapsOfCompany = async (idCompany: number): Promise<{
  partSalariale: number;
  partPatronale: number;
  total: number;
}> => {
  const cnapsComptes = await prisma.cnaps.findMany({
    where: { utilisateur: { profession: { idEntreprise: idCompany } } },
    select : {
        montantEmploye: true,
        montantEmployeur: true
    }
  });

  let partSalariale = 0;
  let partPatronale = 0;

  cnapsComptes.forEach(c => {
    partSalariale += c.montantEmploye;
    partPatronale += c.montantEmployeur;
  });

  return {
    partSalariale,
    partPatronale,
    total: partSalariale + partPatronale
  };
};
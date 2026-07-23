// src/Middlewares/AbonnementMiddleware.ts
// ─────────────────────────────────────────────────────────────────────────────
// Middleware de contrôle d'accès basé sur l'abonnement actif.
//
// Utilisation dans les routes :
//   import { requireAbonnement, requirePdf, requireVip } from "../../Middlewares/AbonnementMiddleware.ts"
//
//   router.post('/facture', allAdmin, requireAbonnement, requirePdf, handler)
//   router.get('/graphiques/vip', allAdmin, requireAbonnement, requireVip, handler)
//   router.get('/dashboard', allAdmin, requireAbonnement, handler)  // lecture seule OK
// ─────────────────────────────────────────────────────────────────────────────

import type { Request, Response, NextFunction } from "express";
import { PrismaClient, StatutAbonnement } from "../generated/prisma/index.js";

const prisma = new PrismaClient();

// ─── Cache mémoire léger (évite de taper la DB à chaque requête) ──────────
// TTL de 60 secondes — le cron met à jour les statuts toutes les 10 minutes
interface CacheEntry {
  allowed: boolean;
  pdfEnabled: boolean;
  vipGraphics: boolean;
  nombreUtilisateurs: number;
  formule: string;
  expiredAt: number; // timestamp ms
}

const subscriptionCache = new Map<number, CacheEntry>();
const CACHE_TTL_MS = 60_000; // 60 secondes

async function getSubscriptionStatus(idEntreprise: number): Promise<CacheEntry> {
  const cached = subscriptionCache.get(idEntreprise);
  if (cached && Date.now() < cached.expiredAt) {
    return cached;
  }

  const abonnement = await prisma.abonnement.findFirst({
    where: {
      idEntreprise,
      statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
      endDate: { gte: new Date() },
    },
    include: { offre: true },
    orderBy: { endDate: "desc" },
  });

  const entry: CacheEntry = abonnement
    ? {
      allowed: true,
      pdfEnabled: abonnement.offre.pdfEnabled,
      vipGraphics: abonnement.offre.vipGraphics,
      nombreUtilisateurs: abonnement.offre.nombreUtilisateurs,
      formule: abonnement.offre.formule,
      expiredAt: Date.now() + CACHE_TTL_MS,
    }
    : {
      allowed: false,
      pdfEnabled: false,
      vipGraphics: false,
      nombreUtilisateurs: 0,
      formule: "AUCUN",
      expiredAt: Date.now() + CACHE_TTL_MS,
    };

  subscriptionCache.set(idEntreprise, entry);
  return entry;
}

// Invalider le cache pour une entreprise (à appeler après paiement ou cron)
export function invalidateSubscriptionCache(idEntreprise: number) {
  subscriptionCache.delete(idEntreprise);
}

// ─── Middleware 1 : Vérifie qu'un abonnement actif existe ─────────────────
// Utilisé sur TOUTES les routes protégées (lecture + écriture).
// En lecture seule, on pourrait l'omettre — mais ici on veut quand même
// injecter les droits dans req pour que le frontend sache quoi afficher.
export async function requireAbonnement(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const idEntreprise = req.currentUser?.idEntreprise;
  if (!idEntreprise) {
    return res.status(401).json({ success: false, message: "Non authentifié." });
  }

  const status = await getSubscriptionStatus(idEntreprise);

  // Injecter les droits dans req pour les middlewares suivants et les controllers
  (req as any).subscriptionStatus = status;

  // if (!status.allowed) {
  //   return res.status(403).json({
  //     success: false,
  //     suspended: true,
  //     message:
  //       "Votre abonnement a expiré. Les opérations d'écriture sont suspendues. Veuillez renouveler votre abonnement.",
  //   });
  // }

  next();
}

// ─── Middleware 2 : Vérifie que l'offre inclut l'export PDF ───────────────
export async function requirePdf(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const status = (req as any).subscriptionStatus as CacheEntry | undefined;

  // Si requireAbonnement n'a pas été appelé avant, on récupère le statut
  const idEntreprise = req.currentUser?.idEntreprise;
  const effectiveStatus =
    status ?? (idEntreprise ? await getSubscriptionStatus(idEntreprise) : null);

  if (!effectiveStatus?.pdfEnabled) {
    return res.status(403).json({
      success: false,
      featureBlocked: "pdf",
      message:
        "L'export PDF n'est pas inclus dans votre offre actuelle. Passez à PREMIUM ou VIP.",
    });
  }

  next();
}

// ─── Middleware 3 : Vérifie que l'offre inclut les graphiques VIP ─────────
export async function requireVip(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const status = (req as any).subscriptionStatus as CacheEntry | undefined;

  const idEntreprise = req.currentUser?.idEntreprise;
  const effectiveStatus =
    status ?? (idEntreprise ? await getSubscriptionStatus(idEntreprise) : null);

  if (!effectiveStatus?.vipGraphics) {
    return res.status(403).json({
      success: false,
      featureBlocked: "vip_graphics",
      message:
        "Les graphiques avancés sont réservés à l'offre VIP. Mettez à niveau votre abonnement.",
    });
  }

  next();
}

// ─── Middleware 4 : Mode lecture seule (ne bloque pas, mais flag le statut) ──
// À utiliser sur les routes GET pour enrichir la réponse avec les droits
export async function injectSubscriptionInfo(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const idEntreprise = req.currentUser?.idEntreprise;
  if (idEntreprise) {
    const status = await getSubscriptionStatus(idEntreprise);
    (req as any).subscriptionStatus = status;
  }
  next();
}


// Assurer que le nombre d'utilisateurs dans une offre ne soit pas dépassé
export async function garanteeUsersSubscriptionAcceptedNumber(
  req: Request,
  res: Response,
  next: NextFunction
) {

  const idUser = req.currentUser?.userId
  const user = await prisma.utilisateur.findUnique({where:{id: idUser!}, include:{profession:true}})
  if(!user){
    return res.status(403).send({
      success: false,
      message: "Vérifier les informations sur l'utilisateur."
    })
  }
  const profession = await prisma.profession.findUnique({where:{id:user.profession?.id!},select:{idEntreprise:true}})
  if(!profession){
    return res.status(403).send({
      success: false,
      message: "Vérifier les informations sur la profession de l'utilisateur."
    })
  }

  const idEntreprise = user.profession?.idEntreprise!

  if (idEntreprise) {

    const theCompany = await prisma.entreprise.findUnique({
      where: { id: idEntreprise }
    })

    if (!theCompany) {
      return res.status(403).send({
        success: false,
        message: "Identifiant de l'entreprise introuvable."
      })
    }

    const usersInTheCompanyCount = await prisma.utilisateur.count({
      where: { profession: { idEntreprise } }
    })

    const actualSubscription = await prisma.abonnement.findFirst({
      where: {
        statut: { in: ["ACTIF", "ESSAI"] }
      },
      include: {
        offre: true
      }
    })

    if (usersInTheCompanyCount === actualSubscription?.offre.nombreUtilisateurs) {
      return res.status(403).send({
        success: false,
        message: `${actualSubscription.offre.formule !== "ESSAI" ?
          "Vous avez déjà atteint le nombre maximum d'utilisateurs autorisé dans l'offre de votre abonnement actuel."
          : "L'offre d'essai n'autorise pas plus d'un utilisateur. Veuillez vous abonner pour avoir beaucoup plus d'avantages."
        }`
      })
    }

    next()

  }

}

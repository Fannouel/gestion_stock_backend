// src/middlewares/AuthMiddleware.ts

import { type NextFunction, type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import {PrismaClient}  from '../generated/prisma/index.js'

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_TOKEN!;
console.log("JWT_TOKEN =", process.env.JWT_TOKEN);
console.log("JWT_SECRET =", process.env.JWT_SECRET);
// Type étendu pour Express Request
declare global {
  namespace Express {
    interface Request {
      currentUser?: {
        userId: number;
        email: string;
        nom: string;
        role: "ADMIN" | "USER" | "SUPERADMIN";
        idEntreprise: number;
        token:string
      };
    }
  }
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 1. Récupérer le header Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ success: false, message: "Token manquant ou invalide" });
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({ success: false, message: "Token manquant" });
      return;
    }

    const blackListedToken = await prisma.blackListedTokens.count({
      where:{
        token
      }
    })

    if(blackListedToken>0){
      res.status(401).json({ success: false, message:  "Token expiré ou session arrétée." });
    }else{
      // 2. Vérifier et décoder le token
      const decoded = jwt.verify(token, JWT_SECRET) as any;
  
      if (!decoded.userId) {
        res.status(401).json({ success: false, message:  "Token invalide" });
        return;
      }
  
      // 3. Récupérer l'utilisateur depuis la DB (avec vérification qu'il existe toujours)
      const user = await prisma.utilisateur.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          nom: true,
          role: true,
          profession: {
            select: {
              idEntreprise: true,
            },
          },
        },
      });
  
      if (!user) {
        res.status(401).json({ success: false, message: "Utilisateur introuvable ou supprimé" });
        return;
      }
  
      if (!user.profession?.idEntreprise) {
        res.status(403).json({ success: false, message: "Utilisateur sans entreprise assignée" });
        return;
      }
  
      // 4. Injecter les infos dans req.currentUser
      req.currentUser = {
        userId: user.id,
        email: user.email,
        nom: user.nom,
        role: user.role,
        idEntreprise: user.profession.idEntreprise,
        token
      };
  
      // // 5. (Optionnel) Mettre à jour la dernière activité / session ouverte
      // // Tu peux aussi ne le faire qu'au login, mais ici on prolonge la session
      // await ConnectionTracker.logLogin(user.id, req).catch(() => {
      //   // Silently fail – pas bloquant
      // });
  
      // 6. Continuer
      next();
    }
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      res.status(401).json({ success: false, message: "Token expiré. Veuillez vous reconnecter." });
    } else if (error.name === "JsonWebTokenError") {
      res.status(401).json({ success: false, message: "Token invalide" });
    } else {
      console.error("Erreur AuthMiddleware:", error);
      res.status(500).json({ success: false, message: "Erreur d'authentification" });
    }
  }
};

// Middleware optionnel : ADMIN seulement
export const adminOnly = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  
  if (!req.currentUser) {
    res.status(401).json({ success: false, message: "Authentification requise" });
    return;
  }

  if (req.currentUser.role !== "ADMIN")  {
    res.status(403).json({ success: false, message: "Accès refusé. Administrateur requis." });
    return;
  }

  next();
};

export const superAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  
  if (!req.currentUser) {
    console.log(req.currentUser)
    res.status(401).json({ success: false, message:  "Authentification requise" });
    return;
  }

  if (req.currentUser.role !== "SUPERADMIN") {
    res.status(403).json({ success: false, message:  "Accès refusé. Super-Administrateur requis." });
    return;
  }

  next();
};

export const justAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  
  if (!req.currentUser) {
    res.status(401).json({ success: false, message:  "Authentification requise" });
    return;
  }

  if (!req.currentUser.role.endsWith("ADMIN")) {
    res.status(403).json({ success: false, message:  "Accès refusé. Administrateur requis." });
    return;
  }

  next();
};

// Middleware combiné (auth + admin)
export const authAdmin = [authMiddleware, adminOnly]
export const allAdmin = [authMiddleware, justAdmin]
export const supAdmin = [authMiddleware, superAdmin]
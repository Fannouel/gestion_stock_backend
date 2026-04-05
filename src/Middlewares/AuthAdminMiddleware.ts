
import { type NextFunction, type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import {PrismaClient}  from '../generated/prisma/index.js'

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_TOKEN!;

// Type étendu pour Express Request
declare global {
  namespace Express {
    interface Request {
      currentAdmin?: {
        userId: number;
        email: string;
        nom: string;
        token:string
      };
    }
  }
}

export const authAdminMiddleware = async (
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
      const user = await prisma.admin.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          nom: true
        },
      });
  
      if (!user) {
        res.status(401).json({ success: false, message: "Utilisateur introuvable ou supprimé" });
        return;
      }

  
      // 4. Injecter les infos dans req.currentUser
      req.currentAdmin = {
        userId: user.id,
        email: user.email,
        nom: user.nom,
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
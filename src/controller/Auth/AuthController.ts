import { compare, hash } from "bcrypt";
import crypto from "crypto"
import { PrismaClient, type Utilisateur } from "../../generated/prisma/index.js";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { CurrentUser, LoginPayload, LoginResponse } from "../../interfaces/interfaces.ts";
import AuthenticationTracker from "../../utils/tasks/AuthenticationTracker.ts";
import { addDays, addMinutes, isAfter, startOfMonth } from "date-fns";
import { sendPasswordResetEmail } from "../../utils/Mail/Mailer.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import CnapsController from "../Cnaps/CnapsController.ts";
import { userInfo } from "os";

const prisma: PrismaClient = new PrismaClient();
const { sign, verify } = jwt;

// Clé secrète JWT - À stocker dans les variables d'environnement
const JWT_SECRET = process.env.JWT_TOKEN || "7FUVHVMB!89VA642I0X3C";
const JWT_EXPIRES_TIME_MINUTES = 1;

interface resetPassword {
  code: string,
  newPassword: string,
  email:string
}

interface ResponseUser {
  success: boolean,
  data?: Utilisateur,
  message?: string
}

export default class AuthController {

  static async login(data: LoginPayload, req: any): Promise<LoginResponse> {
    const { email, password } = data;

    const user = await prisma.utilisateur.findUnique({
      where: { email },
      include: {
        profession: {
          select: {
            poste: true,
            entreprise: true
          }
        }
      }
    });

    const abonnement = await prisma.abonnement.findFirst({
      where: {
        endDate: {
          gte: startOfMonth(new Date())
        }
      }
    })

    if (!user) {
      return {
        success: false,
        message: "Adresse email incorrect ou inexistant."
      };
    }

    if (await compare(password, user.mdp)) {

      let initializingTokenDate = new Date()
      const token: string = sign(
        {
          userId: user.id,
          email: user.email,
          nom: user.nom,
          role: user.role,
          idProfession: user.idProfession,
          idEntreprise: user.profession.entreprise.id,
          created_at: initializingTokenDate,
          expires_at: addMinutes(initializingTokenDate, JWT_EXPIRES_TIME_MINUTES)
        },
        JWT_SECRET,
        {
          noTimestamp: false,
          expiresIn: "15MIN"
        }
      );

      await AuthenticationTracker.logLogin(user.id, req);

      return {
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            nom: user.nom,
            email: user.email,
            role: user.role,
            profession: user.profession
          },
          subscribed: !abonnement ? false : true
        }
      }
    } else {
      return {
        success: false,
        message: "Mot de passe incorect."
      };
    }
  }

  static async verifyToken(token: string): Promise<string> {
    try {
      const decoded = verify(token, JWT_SECRET, { ignoreExpiration: true });

      const tokenData: {
        userId: number,
        email: string,
        nom: string,
        role: string,
        idProfession: number,
        idEntreprise: number,
        iat: number,
        exp: number,
        created_at: Date,
        expires_at: Date
      } = decoded as any;

      console.log(new Date(tokenData.created_at), new Date(tokenData.expires_at));

      /**
       * Si le token est expiré, on renouvelle
       */
      if (isAfter(new Date(), new Date(tokenData.expires_at))) {
        console.log("Expiration confirmed.");
        const { userId, email, nom, role, idProfession, idEntreprise } = tokenData;
        const newCreatedAt = new Date();
        const newExpiresAt = addMinutes(newCreatedAt, JWT_EXPIRES_TIME_MINUTES);
        const newToken: string = sign(
          {
            userId,
            email,
            nom,
            role,
            idProfession,
            idEntreprise,
            created_at: newCreatedAt,
            expires_at: newExpiresAt
          },
          JWT_SECRET,
          {
            noTimestamp: false,
            expiresIn: '15m'
          }
        );
        return newToken;
      }

      return token;
    } catch (error: any) {
      console.log(error)
      throw new Error("Token invalide ou expiré");
    }
  }

  static async register(data: {
    nom: string;
    email: string;
    password: string;
    idProfession: number;
    role: "ADMIN" | "USER" | "SUPERADMIN";
    sexe: "HOMME" | "FEMME";
    cin: string;
    dateEmbauche: Date;
    situation: "CELIBATAIRE" | "MARIE";
    enfants: number;
    cnapsbool: boolean;
    numCnaps?: string;
    montantPersonnel?: number;
    montantEntreprise?: number;
    irsabool: boolean;
    montantIrsa: number;
  }): Promise<ResponseUser> {
    const { cnapsbool, nom, email, password, idProfession, role, cin, sexe, dateEmbauche, situation, enfants = 0, numCnaps, montantPersonnel, montantEntreprise, irsabool, montantIrsa } = data;

    console.log(data)

    // return {
    //   success: true,
    //   message: "Test",
    // }

    // // Vérifier si l'email existe déjà
    const existingUser = await prisma.utilisateur.findUnique({
      where: { email }
    });

    if (existingUser) {
      return {
        success: false,
        message: "Cet email est déjà utilisé"
      }
    }

    // Vérifier si le CIN existe déjà
    const existingUserByCIN = await prisma.utilisateur.findUnique({
      where: { email }
    });

    if (existingUserByCIN) {
      return {
        success: false,
        message: "Assurez que votre CIN soit valide."
      }
    }

    const profession = await prisma.profession.findUnique({ where: { id: idProfession } })

    if (!profession) {
      return {
        success: false,
        message: "Profession introuvable."
      }
    }

    // Hasher le mot de passe
    const hashedPassword = await hash(password, 12);

    // Créer une matriculation
    const matricule = `${profession.poste.toUpperCase().substring(0, 3)}${(Math.random() * 1000).toFixed(0)}E${profession.idEntreprise}`

    let newUser
    //Gestion CNAPS
    if (cnapsbool && montantEntreprise && montantPersonnel) {
      newUser = await prisma.utilisateur.create({
        data: {
          nom,
          email,
          mdp: hashedPassword,
          idProfession,
          role,
          matricule,
          cin,
          sexe,
          situation,
          dateEmbauche: new Date(dateEmbauche),
          enfants,
          boolcnaps: cnapsbool,
          numeroCnaps: numCnaps!,
          irsabool
        },
        include: {
          profession: true
        }
      });

      const cnapsCompte = await CnapsController.add({ idPoste: idProfession, idUser: newUser.id, numberCnaps: numCnaps!, idEntreprise: profession.idEntreprise, montantPersonnel, montantEntreprise })

      return {
        success: true,
        data: newUser
      };
    }

    newUser = await prisma.utilisateur.create({
      data: {
        nom,
        email,
        mdp: hashedPassword,
        idProfession,
        role,
        matricule,
        cin,
        sexe,
        situation,
        dateEmbauche: new Date(dateEmbauche),
        enfants,
        boolcnaps: cnapsbool,
        irsabool
      },
      include: {
        profession: true
      }
    });

    if (irsabool && montantIrsa) {
      const irsa = await prisma.irsa.create({
        data: {
          idUser: newUser.id,
          montant: montantIrsa
        }
      })
    }
    return {
      success: true,
      data: newUser
    };
    // // Créer l'utilisateur

  }

  static extractTokenFromHeader(authHeader: string | undefined): string {
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new Error("Token manquant ou format incorrect");
    }
    return authHeader.substring(7);
  }

  static async logout(user: CurrentUser) {
    await AuthenticationTracker.logLogout(user.userId!)
    await prisma.blackListedTokens.create({
      data: {
        token: user.token,
        expired: addDays(new Date(), 2)
      }
    })
    return {
      success: true,
      message: "Déconnexion réussie"
    };
  }

  private static generateResetCode(): string {
  // Générer 3 bytes (24 bits) ce qui donne environ 16 millions de possibilités
  const randomBytes = crypto.randomBytes(3);
  // Convertir en entier et prendre les 6 derniers chiffres
  const randomNumber = randomBytes.readUIntBE(0, 3);
  // Formater pour avoir toujours 6 chiffres
  return (randomNumber % 1000000).toString().padStart(6, '0');
}

  // 1. Demande de réinitialisation
  static async forgotPassword(email: string): Promise<any> {
    const user = await prisma.utilisateur.findUnique({ where: { email }, include: { profession: true } });

    console.log(user)
    if (!user) {
      return { message: "Si l'adresse existe, un e-mail a été envoyé." };
    }

    // Supprimer les anciens codes
    await prisma.passwordReset.deleteMany({ where: { email } });

    const code = this.generateResetCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min

    await prisma.passwordReset.create({
      data: {
        email,
        code,
        expiresAt,
      },
    });

    const mailSending = await sendPasswordResetEmail(email, code, user.profession.idEntreprise);

    await saveActivity({
      idUser: user.id,
      action: "Demande de changement de mot de passe"
    })

    return mailSending
  }

  // 2. Vérification du token + réinitialisation
  static async resetPassword(data: resetPassword): Promise<{ success:boolean, message: string }> {

    const { newPassword, code,email } = data

    const user = await prisma.utilisateur.findUnique({ where: { email } });

    if (!user) {
      return { success: false, message: "Utilisateur introuvable." }
    }

    if (newPassword.length < 6) {
      return { success: false, message: "Le mot de passe doit contenir au moins 6 caractères." }
    }

    const resetRequest = await prisma.passwordReset.findUnique({
      where: { code },
    });

    if (!resetRequest) {
      return { success: false, message: "Code de récupération invalide." }
    }

    if (resetRequest.used) {
      return { success: false, message: "Ce code a déjà été utilisé." }
    }

    if (new Date() > resetRequest.expiresAt) {
      return { success: false, message: "Ce code a expiré. Veuillez demander une nouvelle réinitialisation." }
    }

    // Mettre à jour le mot de passe
    const updatedUser = prisma.utilisateur.update({
      where: { email: resetRequest.email },
      data: {
        mdp: await hash(newPassword, 12),
      },
    });

    // Marquer comme utilisé + supprimer les autres
    await prisma.passwordReset.update({
      where: { code },
      data: { used: true },
    });

    // Optionnel : déconnecter toutes les sessions (sécurité)
    await AuthenticationTracker.logLogout((await updatedUser).id);

    await saveActivity({
      idUser: user.id,
      action: "Changement de mot de passe"
    })

    return { success:true ,message: "Mot de passe réinitialisé avec succès !" };

  }
}
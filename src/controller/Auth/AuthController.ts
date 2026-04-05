import { compare, hash } from "bcrypt";
import crypto from "crypto"
import { PrismaClient, type Utilisateur } from "../../generated/prisma/index.js";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { CurrentUser, LoginPayload, LoginResponse } from "../../interfaces/interfaces.ts";
import AuthenticationTracker from "../../utils/tasks/AuthenticationTracker.ts";
import { addDays, addHours, isAfter, startOfMonth } from "date-fns"; // ✅ addMinutes → addHours
import { sendPasswordResetEmail } from "../../utils/Mail/Mailer.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import CnapsController from "../Cnaps/CnapsController.ts";

const prisma: PrismaClient = new PrismaClient();
const { sign, verify } = jwt;

const JWT_SECRET:string = process.env.JWT_TOKEN! ;

// ✅ FIX 1 : était "1" (1 minute), maintenant 1 heure
const JWT_EXPIRES_TIME_HOURS = 1;

interface resetPassword {
  code: string,
  newPassword: string,
  email: string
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
            entreprise: true,
            reference: true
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

      const initializingTokenDate = new Date();

      // ✅ FIX 2 : expires_at utilise addHours (1h) au lieu de addMinutes
      // ✅ FIX 3 : expiresIn était "15MIN" (invalide pour jsonwebtoken), maintenant "1h"
      const token: string = sign(
        {
          userId: user.id,
          email: user.email,
          nom: user.nom,
          role: user.role,
          idProfession: user.idProfession,
          idEntreprise: user.profession.entreprise.id,
          created_at: initializingTokenDate,
          expires_at: addHours(initializingTokenDate, JWT_EXPIRES_TIME_HOURS)
        },
        JWT_SECRET,
        {
          noTimestamp: false,
          expiresIn: "1h" // ✅ chaîne valide pour jsonwebtoken
        }
      );

      await AuthenticationTracker.logLogin(user.id, req);

      console.log({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            nom: user.nom,
            email: user.email,
            role: user.role,
            profession: {
              entreprise: user.profession.entreprise,
              poste: user.profession.poste,
              reference: user.profession.reference
            }
          },
          subscribed: !abonnement ? false : true
        }
      })

      return {
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            nom: user.nom,
            email: user.email,
            role: user.role,
            profession: {
              entreprise: user.profession.entreprise,
              poste: user.profession.poste,
              reference: user.profession.reference
            }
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

      /**
       * Si le token est expiré, on renouvelle pour 1h supplémentaire
       */
      if (isAfter(new Date(), new Date(tokenData.expires_at))) {
        console.log("Token expiré → renouvellement.");
        const { userId, email, nom, role, idProfession, idEntreprise } = tokenData;
        const newCreatedAt = new Date();

        // ✅ FIX 4 : renouvellement aussi sur 1h
        const newExpiresAt = addHours(newCreatedAt, JWT_EXPIRES_TIME_HOURS);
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
            expiresIn: '1h' // ✅ cohérent avec le login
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
    role: "ADMIN" | "USER";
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
    salaire: number
  }): Promise<ResponseUser> {
    const { cnapsbool, nom, email, password, idProfession, role, cin, sexe, dateEmbauche, situation, enfants = 0, numCnaps, montantPersonnel, montantEntreprise, irsabool, montantIrsa, salaire } = data;

    const existingUser = await prisma.utilisateur.findUnique({
      where: { email }
    });

    if (existingUser) {
      return {
        success: false,
        message: "Cet email est déjà utilisé"
      }
    }

    const existingUserByCIN = await prisma.utilisateur.findUnique({
      where: { cin }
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

    const hashedPassword = await hash(password, 12);
    const matricule = `${profession.poste.toUpperCase().substring(0, 3)}${(Math.random() * 1000).toFixed(0)}E${profession.idEntreprise}`

    let newUser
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
          irsabool, 
          salaire
        },
        include: {
          profession: true
        }
      });

      await CnapsController.add({ idPoste: idProfession, idUser: newUser.id, numberCnaps: numCnaps!, idEntreprise: profession.idEntreprise, montantPersonnel, montantEntreprise })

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
        irsabool,
        salaire
      },
      include: {
        profession: true
      }
    });

    if (irsabool && montantIrsa) {
      await prisma.irsa.create({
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
    const randomBytes = crypto.randomBytes(3);
    const randomNumber = randomBytes.readUIntBE(0, 3);
    return (randomNumber % 1000000).toString().padStart(6, '0');
  }

  static async forgotPassword(email: string): Promise<any> {
    const user = await prisma.utilisateur.findUnique({ where: { email }, include: { profession: true } });

    if (!user) {
      return { message: "Si l'adresse existe, un e-mail a été envoyé." };
    }

    await prisma.passwordReset.deleteMany({ where: { email } });

    const code = this.generateResetCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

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

  static async resetPassword(data: resetPassword): Promise<{ success: boolean, message: string }> {
    const { newPassword, code, email } = data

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

    const updatedUser = prisma.utilisateur.update({
      where: { email: resetRequest.email },
      data: {
        mdp: await hash(newPassword, 12),
      },
    });

    await prisma.passwordReset.update({
      where: { code },
      data: { used: true },
    });

    await AuthenticationTracker.logLogout((await updatedUser).id);

    await saveActivity({
      idUser: user.id,
      action: "Changement de mot de passe"
    })

    return { success: true, message: "Mot de passe réinitialisé avec succès !" };
  }
}
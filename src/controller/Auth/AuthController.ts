import { compare, hash } from "bcrypt";
import crypto from "crypto";
import { type Profession, type Utilisateur } from "../../generated/prisma/index.js";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { CurrentUser, LoginPayload, LoginResponse } from "../../interfaces/interfaces.ts";
import AuthenticationTracker from "../../utils/tasks/AuthenticationTracker.ts";
import { addDays, addHours, isAfter, startOfMonth } from "date-fns";
import { sendPasswordResetEmail } from "../../utils/Mail/Mailer.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import CnapsController from "../Cnaps/CnapsController.ts";
import { prisma } from "../../lib/prisma.ts";
const { sign, verify } = jwt;

const JWT_SECRET: string = process.env.JWT_SECRET!;
const JWT_EXPIRES_TIME_HOURS = 1;

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface ResetPassword {
  code: string;
  newPassword: string;
  email: string;
}

interface ResponseUser {
  success: boolean;
  data?: Utilisateur;
  message?: string;
}

/**
 * Payload complet pour l'inscription.
 *
 * Champs OBLIGATOIRES (toujours requis) :
 *   nom, email, password, role
 *
 * Champs CONDITIONNELS selon infoperso :
 *   Si infoperso = true  → idProfession, sexe, cin, dateEmbauche, situation,
 *                          salaire sont attendus (mais restent techniquement
 *                          optionnels pour éviter un crash si oubliés).
 *   Si cnapsbool = true  → numCnaps, montantPersonnel, montantEntreprise
 *   Si irsabool  = true  → montantIrsa
 */
interface RegisterPayload {
  nom: string;
  email: string;
  password: string;
  role?: "ADMIN" | "USER";
  // Activation des blocs optionnels
  infoperso: boolean;
  cnapsbool?: boolean;
  irsabool?: boolean;
  // Infos personnelles (facultatives)
  idProfession?: number;
  sexe?: "HOMME" | "FEMME";
  cin?: string;
  dateEmbauche?: Date;
  situation?: "CELIBATAIRE" | "MARIE";
  enfants?: number;
  salaire?: number;
  // CNAPS (facultatif)
  numCnaps?: string;
  montantPersonnel?: number;
  montantEntreprise?: number;
  // IRSA (facultatif)
  montantIrsa?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS PRIVÉS
// ─────────────────────────────────────────────────────────────────────────────

/** Génère un matricule unique à partir du poste et de l'entreprise. */
function buildMatricule(poste: string, idEntreprise: number): string {
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  return `${poste.toUpperCase().substring(0, 3)}${rand}E${idEntreprise}`;
}

/** Génère un matricule neutre quand aucune profession n'est renseignée. */
function buildAnonymousMatricule(): string {
  return `USR${Date.now().toString().substring(7)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER
// ─────────────────────────────────────────────────────────────────────────────

export default class AuthController {

  // ── LOGIN ─────────────────────────────────────────────────────────────────

  static async login(data: LoginPayload, req: any): Promise<LoginResponse> {
    const { email, password } = data;

    const user = await prisma.utilisateur.findUnique({
      where: { email },
      include: {
        profession: {
          select: { poste: true, entreprise: true, reference: true },
        },
      },
    });

    if (!user) {
      return { success: false, message: "Adresse email incorrecte ou inexistante." };
    }

    const passwordMatch = await compare(password, user.mdp);
    if (!passwordMatch) {
      return { success: false, message: "Mot de passe incorrect." };
    }

    const abonnement = await prisma.abonnement.findFirst({
      where: { endDate: { gte: startOfMonth(new Date()) } },
    });

    const now = new Date();
    const token: string = sign(
      {
        userId: user.id,
        email: user.email,
        nom: user.nom,
        role: user.role,
        idProfession: user.idProfession,
        idEntreprise: user.profession?.entreprise?.id ?? null,
        created_at: now,
        expires_at: addHours(now, JWT_EXPIRES_TIME_HOURS),
      },
      JWT_SECRET,
      { noTimestamp: false, expiresIn: "1h" }
    );

    await AuthenticationTracker.logLogin(user.id, req);

    let prof = user.profession
      ? {
        entreprise: user.profession.entreprise,
        poste: user.profession.poste,
        reference: user.profession.reference,
      }
      : null
    return {
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          nom: user.nom,
          email: user.email,
          role: user.role,
          profession: prof!,
        },
        subscribed: !!abonnement,
      },
    };
  }

  // ── REGISTER ──────────────────────────────────────────────────────────────

  /**
   * Inscription en deux modes :
   *
   * MODE SIMPLE   (infoperso = false | undefined)
   *   → Crée l'utilisateur avec nom + email + mdp + role uniquement.
   *   → Un matricule anonyme est généré automatiquement.
   *   → IRSA créé si irsabool = true && montantIrsa fourni.
   *
   * MODE COMPLET  (infoperso = true)
   *   → Valide et rattache une Profession existante (idProfession requis).
   *   → Renseigne cin, sexe, situation, dateEmbauche, enfants, salaire.
   *   → CNAPS créé si cnapsbool = true && montants fournis.
   *   → IRSA créé si irsabool  = true && montantIrsa fourni.
   */
  static async register(data: RegisterPayload): Promise<ResponseUser> {
    console.log(`[register] START email=${data.email} infoperso=${data.infoperso} role=${data.role ?? 'USER'}`);

    const {
      nom, email, password,
      role = "USER",
      infoperso,
      cnapsbool = false,
      irsabool = false,
      idProfession,
      sexe, cin, dateEmbauche,
      situation, enfants = 0, salaire,
      numCnaps, montantPersonnel, montantEntreprise,
      montantIrsa,
    } = data;

    // ── 1. Vérification email unique ──────────────────────────────────────
    console.log(`[register] checking email uniqueness for ${email}`);
    const existing = await prisma.utilisateur.findUnique({ where: { email } });
    if (existing) {
      console.warn(`[register] email already exists: ${email}`);
      return { success: false, message: "Un compte existe déjà pour cet email." };
    }
    console.log(`[register] email is available`);

    // ── 2. Vérification CIN unique (si fourni) ────────────────────────────
    if (cin) {
      console.log(`[register] checking CIN uniqueness: ${cin}`);
      const existingByCin = await prisma.utilisateur.findFirst({ where: { cin } });
      if (existingByCin) {
        console.warn(`[register] CIN already used: ${cin}`);
        return { success: false, message: "Ce numéro CIN est déjà associé à un compte." };
      }
      console.log(`[register] CIN is available`);
    }

    console.log(`[register] hashing password...`);
    const hashedPassword = await hash(password, 12);
    console.log(`[register] password hashed`);

    // ════════════════════════════════════════════════════════════════════
    // MODE COMPLET — infoperso = true
    // ════════════════════════════════════════════════════════════════════
    if (infoperso) {
      console.log(`[register] MODE COMPLET — idProfession=${idProfession}`);

      if (!idProfession) {
        console.warn(`[register] missing idProfession in mode complet`);
        return { success: false, message: "La profession est requise lorsque les données personnelles sont activées." };
      }

      console.log(`[register] fetching profession id=${idProfession}`);
      const profession = await prisma.profession.findUnique({ where: { id: idProfession } });
      if (!profession) {
        console.warn(`[register] profession not found id=${idProfession}`);
        return { success: false, message: "Profession introuvable." };
      }
      console.log(`[register] profession found: ${profession.poste} entreprise=${profession.idEntreprise}`);

      const matricule = buildMatricule(profession.poste, profession.idEntreprise);
      console.log(`[register] matricule generated: ${matricule}`);

      console.log(`[register] creating user in DB...`);
      const newUser = await prisma.utilisateur.create({
        data: {
          nom,
          email,
          mdp: hashedPassword,
          role,
          matricule,
          infoPersoEnable: true,
          idProfession: profession.id,
          cin: cin ?? null,
          sexe: sexe ?? null,
          situation: situation ?? null,
          dateEmbauche: dateEmbauche ? new Date(dateEmbauche) : null,
          enfants,
          salaire: salaire ?? null,
          boolcnaps: cnapsbool,
          irsabool,
        },
      });
      console.log(`[register] user created id=${newUser.id} email=${newUser.email}`);

      if (cnapsbool && numCnaps && montantPersonnel && montantEntreprise) {
        console.log(`[register] creating CNAPS for user id=${newUser.id}`);
        await CnapsController.add({
          idPoste: idProfession,
          idUser: newUser.id,
          numberCnaps: numCnaps,
          idEntreprise: profession.idEntreprise,
          montantPersonnel,
          montantEntreprise,
        });
        console.log(`[register] CNAPS created`);
      }

      if (irsabool && montantIrsa) {
        console.log(`[register] creating IRSA for user id=${newUser.id}`);
        await prisma.irsa.create({ data: { idUser: newUser.id, montant: montantIrsa } });
        console.log(`[register] IRSA created`);
      }

      console.log(`[register] saving activity...`);
      await saveActivity({
        idUser: newUser.id,
        action: JSON.stringify({ type: "Inscription (mode complet)", data: { id: newUser.id, email } }),
      });
      console.log(`[register] DONE (mode complet) id=${newUser.id}`);

      return { success: true, data: newUser };
    }

    // ════════════════════════════════════════════════════════════════════
    // MODE SIMPLE — infoperso = false
    // ════════════════════════════════════════════════════════════════════
    console.log(`[register] MODE SIMPLE`);
    const matricule = buildAnonymousMatricule();
    console.log(`[register] matricule generated: ${matricule}`);

    console.log(`[register] creating user in DB...`);
    const newUser = await prisma.utilisateur.create({
      data: {
        nom,
        email,
        mdp: hashedPassword,
        role,
        matricule,
        infoPersoEnable: false,
        boolcnaps: cnapsbool,
        irsabool,
      },
    });
    console.log(`[register] user created id=${newUser.id} email=${newUser.email}`);

    if (irsabool && montantIrsa) {
      console.log(`[register] creating IRSA for user id=${newUser.id}`);
      await prisma.irsa.create({ data: { idUser: newUser.id, montant: montantIrsa } });
      console.log(`[register] IRSA created`);
    }

    console.log(`[register] saving activity...`);
    await saveActivity({
      idUser: newUser.id,
      action: JSON.stringify({ type: "Inscription (mode simple)", data: { id: newUser.id, email } }),
    });
    console.log(`[register] DONE (mode simple) id=${newUser.id}`);

    return { success: true, data: newUser };
  }

  // ── VERIFY TOKEN ──────────────────────────────────────────────────────────

  static async verifyToken(token: string): Promise<string> {
    try {
      const decoded = verify(token, JWT_SECRET, { ignoreExpiration: true });

      const tokenData = decoded as {
        userId: number; email: string; nom: string; role: string;
        idProfession: number; idEntreprise: number;
        iat: number; exp: number; created_at: Date; expires_at: Date;
      };

      if (isAfter(new Date(), new Date(tokenData.expires_at))) {
        const { userId, email, nom, role, idProfession, idEntreprise } = tokenData;
        const now = new Date();
        return sign(
          { userId, email, nom, role, idProfession, idEntreprise, created_at: now, expires_at: addHours(now, JWT_EXPIRES_TIME_HOURS) },
          JWT_SECRET,
          { noTimestamp: false, expiresIn: "1h" }
        );
      }

      return token;
    } catch (error) {
      throw new Error("Token invalide ou expiré");
    }
  }

  // ── HELPERS ───────────────────────────────────────────────────────────────

  static extractTokenFromHeader(authHeader: string | undefined): string {
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new Error("Token manquant ou format incorrect");
    }
    return authHeader.substring(7);
  }

  // ── LOGOUT ────────────────────────────────────────────────────────────────

  static async logout(user: CurrentUser) {
    await AuthenticationTracker.logLogout(user.userId!);
    await prisma.blackListedTokens.create({
      data: { token: user.token, expired: addDays(new Date(), 2) },
    });
    return { success: true, message: "Déconnexion réussie." };
  }

  // ── MOT DE PASSE OUBLIÉ ───────────────────────────────────────────────────

  private static generateResetCode(): string {
    const bytes = crypto.randomBytes(3);
    return (bytes.readUIntBE(0, 3) % 1_000_000).toString().padStart(6, "0");
  }

  static async forgotPassword(email: string): Promise<any> {
    const maskEmail = (value: string) => {
      const [local = "", domain = ""] = value.split("@");
      if (!domain) return "***";
      if (!local) return `***@${domain}`;
      const safeLocal = local.length <= 2 ? "***" : `${local[0]}***${local.slice(-1)}`;
      return `${safeLocal}@${domain}`;
    };

    console.log(`[forgot-password] request received for ${maskEmail(email)}`);

    // DEBUG TEMPORAIRE — à supprimer après diagnostic
    const allUsers = await prisma.utilisateur.findMany({ select: { email: true, actif: true } });
    console.log(`[forgot-password] users in DB (${allUsers.length}):`, allUsers.map(u => `${maskEmail(u.email)} actif=${u.actif}`));

    const user = await prisma.utilisateur.findUnique({
      where: { email },
      include: { profession: true },
    });

    // Réponse volontairement générique pour ne pas révéler l'existence du compte
    if (!user) {
      console.warn(`[forgot-password] user not found for ${maskEmail(email)}`);
      return { message: "Si l'adresse existe, un e-mail a été envoyé." };
    }

    await prisma.passwordReset.deleteMany({ where: { email } });

    const code = this.generateResetCode();
    await prisma.passwordReset.create({
      data: { email, code, expiresAt: new Date(Date.now() + 15 * 60 * 1000) },
    });

    console.log(`[forgot-password] reset code generated for ${maskEmail(email)}`);

    const mailResult = await sendPasswordResetEmail(
      email,
      code,
      user.profession?.idEntreprise ?? 0
    );

    console.log(
      `[forgot-password] email send result for ${maskEmail(email)}: success=${mailResult.success}`
    );

    await saveActivity({ idUser: user.id, action: "Demande de réinitialisation de mot de passe" });

    return { success: true, message: mailResult.message };
  }

  // ── RESET MOT DE PASSE ────────────────────────────────────────────────────

  static async resetPassword(data: ResetPassword): Promise<{ success: boolean; message: string }> {
    const { newPassword, code, email } = data;

    const user = await prisma.utilisateur.findUnique({ where: { email } });
    if (!user) return { success: false, message: "Utilisateur introuvable." };

    if (newPassword.length < 6) {
      return { success: false, message: "Le mot de passe doit contenir au moins 6 caractères." };
    }

    const resetRequest = await prisma.passwordReset.findUnique({ where: { code } });
    if (!resetRequest) return { success: false, message: "Code de récupération invalide." };
    if (resetRequest.used) return { success: false, message: "Ce code a déjà été utilisé." };
    if (new Date() > resetRequest.expiresAt) {
      return { success: false, message: "Ce code a expiré. Veuillez en demander un nouveau." };
    }

    const updated = await prisma.utilisateur.update({
      where: { email: resetRequest.email },
      data: { mdp: await hash(newPassword, 12) },
    });

    await prisma.passwordReset.update({ where: { code }, data: { used: true } });
    await AuthenticationTracker.logLogout(updated.id);
    await saveActivity({ idUser: user.id, action: "Changement de mot de passe" });

    return { success: true, message: "Mot de passe réinitialisé avec succès !" };
  }
}
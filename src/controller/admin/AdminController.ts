import { compare, hash } from "bcrypt";
import { PrismaClient, type Admin } from "../../generated/prisma/index.js";
import { addDays, addHours } from "date-fns";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { CurrentAdmin } from "../../interfaces/interfaces.ts";

const prisma = new PrismaClient()
const JWT_EXPIRES_TIME_HOURS = 2
const JWT_SECRET = process.env.JWT_TOKEN!
const { sign, verify } = jwt

export async function register(data: {
    nom: string;
    email: string;
    mdp: string;
}): Promise<{ success: boolean, message?: string, data?: Admin }> {
    const { nom, email, mdp } = data;

    const existingUser = await prisma.admin.findUnique({
        where: { email }
    });

    if (existingUser) {
        return {
            success: false,
            message: "Compte lié à cet email déjà existant."
        }
    }

    const hashedPassword = await hash(mdp, 12);

    const newUser = await prisma.admin.create({
        data: {
            nom,
            email,
            mdp: hashedPassword
        }
    });

    return {
        success: true,
        data: newUser
    };
}

export async function logout(admin: CurrentAdmin) {

    await prisma.blackListedTokens.create({
        data: {
            token: admin.token,
            expired: addDays(new Date(), 2)
        }
    })
    
    return {
        success: true,
        message: "Déconnexion réussie"
    };
}

export async function login(data: { email: string, password: string })
    : Promise<{
        success: boolean, message?: string, data?: {
            user: { email: string, nom: string, id: number },
            token: string
        }
    }> {
    const { email, password } = data
    const admin = await prisma.admin.findUnique({
        where: { email }
    })
    if (!admin) {
        return {
            success: false,
            message: "Compte inexistant. Vérifiez votre adresse e-mail."
        }
    }

    if (await compare(password, admin.mdp)) {
        const initializingTokenDate = new Date();

        // ✅ FIX 2 : expires_at utilise addHours (1h) au lieu de addMinutes
        // ✅ FIX 3 : expiresIn était "15MIN" (invalide pour jsonwebtoken), maintenant "1h"
        const token: string = sign(
            {
                userId: admin.id,
                email: admin.email,
                nom: admin.nom,
                created_at: initializingTokenDate,
                expires_at: addHours(initializingTokenDate, JWT_EXPIRES_TIME_HOURS)
            },
            JWT_SECRET,
            {
                noTimestamp: false,
                expiresIn: "2h" // ✅ chaîne valide pour jsonwebtoken
            }
        );

        return {
            success: true,
            data: {
                token,
                user: {
                    id: admin.id,
                    nom: admin.nom,
                    email: admin.email,
                }
            }
        }
    }

    return {
        success: false,
        message: "Mot de passe incorrect. Veillez rééssayer."
    }
}
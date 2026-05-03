import nodemailer from "nodemailer";
import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import jwt from "jsonwebtoken";
import { sendNotification } from "../tasks/NotificationGenerator.ts";

const prisma: PrismaClient = new PrismaClient()
const JWT_SECRET = process.env.JWT_TOKEN || "7FUVHVMB!89VA642I0X3C"

const { verify } = jwt

let transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendPasswordResetEmail = async (email: string, recupCode: string, idCompanyUser: number):Promise<{success: boolean, message: string}> => {

  try {
    const maskEmail = (value: string) => {
      const [local = "", domain = ""] = value.split("@");
      if (!domain) return "***";
      if (!local) return `***@${domain}`;
      const safeLocal = local.length <= 2 ? "***" : `${local[0]}***${local.slice(-1)}`;
      return `${safeLocal}@${domain}`;
    };

    console.log(`[mailer] send password reset email to ${maskEmail(email)} (company=${idCompanyUser})`);
    console.log(
      `[mailer] smtp config host=${process.env.SMTP_HOST || "smtp.gmail.com"} ` +
      `port=${process.env.SMTP_PORT || 587} user=${process.env.SMTP_USER || "<missing>"}`
    );

    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  
    const mailOptions = {
      from: `"${process.env.APP_NAME || "My Business"}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Réinitialisation de votre mot de passe",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
          <h2 style="color: #2c3e50;">Réinitialisation de mot de passe</h2>
          <p>Vous avez demandé à réinitialiser votre mot de passe.</p>
          <p>Ressaisissez le code de récupération ci-dessous pour définir un nouveau mot de passe :</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <div style="background: #3f96d1ff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
              ${recupCode}
            </div>
          </div>
  
          <p><small>Ce code expire dans <strong>15 minutes</strong>.</small></p>
          <p><small>Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</small></p>
        </div>
      `,
    };
  
    try {
      await transporter.verify();
      console.log("[mailer] smtp verify ok");
    } catch (verifyError: any) {
      console.warn("[mailer] smtp verify failed", verifyError?.message || verifyError);
    }

    await transporter.sendMail(mailOptions);
    console.log(`[mailer] password reset email sent to ${maskEmail(email)}`);
    return { success: true, message: "Email de réinitialisation envoyé avec succès." }
  }catch(error:any){
    console.log("Error sending password reset email:", error?.message || error);
    return { success: false, message: "Erreur lors de l'envoi de l'e-mail. Veuillez réessayer plus tard." }
  }
};

interface Message {
  email: string;
  text: string
}

export const receiveMailFromClient = async (data: Message) => {

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false
  })

  const mailOptions = {
    from: `"${data.email}" <${data.email}>`,
    to: process.env.MAIL_SM,
    subject: "Message depuis site web",
    html: `
      <div>
        <p style="font-family: sans-serif;font-size:14px;color:'#0e0707ff'">${data.text.replace('.', '.\n\t')}</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
}

export const sendEmailVerificationCode = async (email: string, code: string) => {
  const mailOptions = {
    from: `"${process.env.APP_NAME || "My business"}" <${process.env.SMTP_USER}>`,
    to: email,
    replyTo: process.env.SMTP_USER,
    subject: "Code de vérification d'e-mail",
    html: `
      <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #4CAF50; color: white; padding: 20px; text-align: center; }
              .content { background: #f9f9f9; padding: 20px; }
              .info { background: white; padding: 15px; margin: 10px 0; border-left: 4px solid #4CAF50; }
              .message { background: white; padding: 20px; margin: 20px 0; white-space: pre-wrap; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2>📧 Code de vérification de mail.</h2>
              </div>
              <div class="content">
                <div class="message">
                  <strong>Le code de vérification de votre mail est de :</strong><br><br>
                  ${code}
                </div>
                <p style="color: #666; font-size: 14px;">
                  Vous avez 10 min pour saisir ce code dans l'application My business.
                </p>
              </div>
              <div class="footer">
                <p>${process.env.APP_NAME || "My Business"} - ${new Date().toLocaleString("fr-FR")}</p>
              </div>
            </div>
          </body>
        </html>
    `
  }

  await transporter.sendMail(mailOptions);

  //Notification
  sendNotification({
    typeNotif: "SUCCESS",
    icon: "email",
    message: "Email envoyé",
    emitType:"PUBLIC",
    socketEvent:"email-status"
  })
}

interface EmailWithAttachment {
  to: string;
  subject: string;
  bodyHtml?: string;
  pdfPath: string;       // chemin absolu vers le PDF
  pdfFilename?: string;  // nom affiché dans la pièce jointe
}

export const sendEmailWithPdfAttachment = async (data: EmailWithAttachment) => {

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const mailOptions = {
    from: `"${process.env.APP_NAME || "My Business"}" <${process.env.SMTP_USER}>`,
    to: data.to,
    replyTo: process.env.SMTP_USER,
    subject: data.subject,
    html: data.bodyHtml ?? `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px;
                  border: 1px solid #ddd; border-radius: 10px;">
        <h2 style="color: #2c3e50;">Document en pièce jointe</h2>
        <p>Veuillez trouver ci-joint le document PDF demandé.</p>
        <div class="footer" style="text-align:center; color:#999; font-size:12px; margin-top:20px;">
          <p>${process.env.APP_NAME || "My Business"} — ${new Date().toLocaleString("fr-FR")}</p>
        </div>
      </div>
    `,
    attachments: [
      {
        filename: data.pdfFilename ?? "document.pdf",
        path: data.pdfPath,          // nodemailer lit le fichier tout seul
        contentType: "application/pdf",
      },
    ],
  };

  await transporter.sendMail(mailOptions);

  // Notification (cohérent avec sendEmailVerificationCode)
  sendNotification({
    typeNotif: "SUCCESS",
    icon: "email",
    message: "Email avec PDF envoyé",
    emitType: "PUBLIC",
    socketEvent: "email-status",
  });
};

// ─── Types ──────────────────────────────────────────────────
interface AccountCreatedMailData {
  to: string;
  nom: string;
  nomEntreprise: string;
  emailConnexion: string;
  passwordTemporaire: string;
  reference: string;
}
 
interface DemandeRejeteeMailData {
  to: string;
  nom: string;
  nomEntreprise: string;
  motif: string;
  reference: string;
}
 
// ─── Mail : compte approuvé ──────────────────────────────────
export async function sendAccountCreatedMail(data: AccountCreatedMailData) {
  const html = `
    <!DOCTYPE html>
    <html lang="fr">
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 0;">
        <tr><td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08);">
            <!-- En-tête -->
            <tr>
              <td style="background:#1a56db;padding:32px 40px;text-align:center;">
                <h1 style="color:#ffffff;margin:0;font-size:24px;letter-spacing:-0.5px;">Votre compte a été créé ✓</h1>
              </td>
            </tr>
            <!-- Corps -->
            <tr>
              <td style="padding:40px;">
                <p style="color:#374151;font-size:16px;margin:0 0 16px;">Bonjour <strong>${data.nom}</strong>,</p>
                <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
                  Nous avons le plaisir de vous informer que votre demande d'inscription a été <strong style="color:#059669;">approuvée</strong>.
                  Votre espace de gestion pour <strong>${data.nomEntreprise}</strong> est désormais actif.
                </p>
 
                <!-- Bloc identifiants -->
                <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:6px;margin-bottom:24px;">
                  <tr><td style="padding:24px;">
                    <p style="margin:0 0 12px;color:#0369a1;font-weight:bold;font-size:14px;text-transform:uppercase;letter-spacing:.5px;">Vos identifiants de connexion</p>
                    <table cellpadding="6" cellspacing="0">
                      <tr>
                        <td style="color:#6b7280;font-size:14px;width:160px;">Email&nbsp;:</td>
                        <td style="color:#111827;font-size:14px;font-weight:600;">${data.emailConnexion}</td>
                      </tr>
                      <tr>
                        <td style="color:#6b7280;font-size:14px;">Mot de passe&nbsp;:</td>
                        <td style="color:#111827;font-size:14px;font-weight:600;font-family:monospace;background:#e0f2fe;padding:2px 8px;border-radius:4px;">${data.passwordTemporaire}</td>
                      </tr>
                      <tr>
                        <td style="color:#6b7280;font-size:14px;">Référence&nbsp;:</td>
                        <td style="color:#6b7280;font-size:13px;">${data.reference}</td>
                      </tr>
                    </table>
                  </td></tr>
                </table>
 
                <!-- Avertissement -->
                <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid #fcd34d;border-radius:6px;margin-bottom:28px;">
                  <tr><td style="padding:16px 20px;">
                    <p style="margin:0;color:#92400e;font-size:14px;">
                      ⚠️ <strong>Important :</strong> Ce mot de passe est temporaire. Veuillez le modifier dès votre première connexion.
                    </p>
                  </td></tr>
                </table>
 
                <p style="color:#6b7280;font-size:14px;margin:0;">
                  Pour toute question, n'hésitez pas à contacter notre support.<br>
                  Bonne utilisation de la plateforme !
                </p>
              </td>
            </tr>
            <!-- Pied -->
            <tr>
              <td style="background:#f9fafb;padding:20px 40px;border-top:1px solid #e5e7eb;text-align:center;">
                <p style="margin:0;color:#9ca3af;font-size:12px;">© ${new Date().getFullYear()} — Tous droits réservés</p>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>
  `;
 
  await transporter.sendMail({
    from: `"Plateforme RH" <${process.env.SMTP_USER}>`,
    to: data.to,
    subject: `✅ Votre compte ${data.nomEntreprise} a été activé`,
    html,
  });
}
 
// ─── Mail : demande rejetée ──────────────────────────────────
export async function sendDemandeRejeteeMail(data: DemandeRejeteeMailData) {
  const html = `
    <!DOCTYPE html>
    <html lang="fr">
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 0;">
        <tr><td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08);">
            <tr>
              <td style="background:#dc2626;padding:32px 40px;text-align:center;">
                <h1 style="color:#ffffff;margin:0;font-size:24px;">Demande d'inscription</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:40px;">
                <p style="color:#374151;font-size:16px;margin:0 0 16px;">Bonjour <strong>${data.nom}</strong>,</p>
                <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
                  Nous avons examiné votre demande d'inscription pour <strong>${data.nomEntreprise}</strong>
                  (réf. <code style="background:#f3f4f6;padding:2px 6px;border-radius:4px;font-size:13px;">${data.reference}</code>).
                  Malheureusement, nous ne sommes pas en mesure de l'approuver pour le moment.
                </p>
 
                <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;margin-bottom:28px;">
                  <tr><td style="padding:20px 24px;">
                    <p style="margin:0 0 8px;color:#b91c1c;font-weight:bold;font-size:14px;">Motif du rejet :</p>
                    <p style="margin:0;color:#7f1d1d;font-size:14px;line-height:1.6;">${data.motif}</p>
                  </td></tr>
                </table>
 
                <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
                  Vous pouvez soumettre une nouvelle demande après avoir corrigé les points mentionnés ci-dessus.
                  Notre équipe reste disponible pour vous accompagner.
                </p>
                <p style="color:#6b7280;font-size:14px;margin:0;">Cordialement,<br>L'équipe de support</p>
              </td>
            </tr>
            <tr>
              <td style="background:#f9fafb;padding:20px 40px;border-top:1px solid #e5e7eb;text-align:center;">
                <p style="margin:0;color:#9ca3af;font-size:12px;">© ${new Date().getFullYear()} — Tous droits réservés</p>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>
  `;
 
  await transporter.sendMail({
    from: `"Plateforme RH" <${process.env.SMTP_USER}>`,
    to: data.to,
    subject: `❌ Demande d'inscription — ${data.nomEntreprise}`,
    html,
  });
}
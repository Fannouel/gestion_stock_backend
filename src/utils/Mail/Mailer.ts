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
  
    await transporter.sendMail(mailOptions);
    return { success: true, message: "Email de réinitialisation envoyé avec succès." }
  }catch(error:any){
    console.log("Error sending password reset email:", error);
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
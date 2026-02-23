import nodemailer from "nodemailer";
import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import jwt from "jsonwebtoken";

const prisma:PrismaClient = new PrismaClient()
const JWT_SECRET = process.env.JWT_TOKEN || "7FUVHVMB!89VA642I0X3C"

const {verify} = jwt

let transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: "",
    pass: "",
  },
});

export const sendPasswordResetEmail = async (email: string, recupCode: string,idCompanyUser:number) => {

  const mailer = await prisma.companyMailer.findFirst({
    where:{entreprise:{
      id:idCompanyUser
    }}
  })
  if(!mailer?.id){
    throw new Error("Le mail d'envoi n'est pas encore configuré.")
  }
  const mailConfig:{email:string,password:string} = verify(mailer?.password!, JWT_SECRET) as any;

  transporter = nodemailer.createTransport({
    host:  process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: mailConfig.email,
      pass: mailConfig.password,
    },
  })

  const mailOptions = {
    from: `"${process.env.APP_NAME || "My Business"}" <${mailConfig.email}>`,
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
};

interface Message{
  email:string;
  text: string
}

export const receiveMailFromClient = async (data:Message)=>{

  transporter = nodemailer.createTransport({
    host:  process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false
  })

  const mailOptions = {
    from: `"${data.email}" <${data.email}>`,
    to: process.env.MAIL_SM,
    subject: "Message depuis site web",
    html: `
      <div>
        <p style="font-family: sans-serif;font-size:14px;color:'#0e0707ff'">${data.text.replace('.','.\n\t')}</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
}
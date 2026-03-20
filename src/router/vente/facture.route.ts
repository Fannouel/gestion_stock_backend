import { Router, type Request, type Response } from "express";
import { authMiddleware } from "../../Middlewares/AuthMiddleware.ts";
import FactureController from "../../controller/vente/FactureController.ts";
import multer from "multer";
import path from "path";
import fs from "fs";
import { sendEmailWithPdfAttachment } from "../../utils/Mail/Mailer.ts";

const factureRouter = Router()

const upload = multer({
  dest: path.join(process.cwd(), 'tmp/factures/'),
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Seuls les fichiers PDF sont acceptés'));
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

/**
 * @swagger
 * /vente/facture:
 *   get:
 *     summary: Lister tous les factures
 *     tags: [Ventes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des factures
 */
factureRouter.get('/',authMiddleware,async (req:Request,res:Response)=>{
    const factures = await FactureController.list(req.currentUser!)
    res.status(200).send(factures)
})

/**
 * @swagger
 * /vente/facture/pay/{id}:
 *   patch:
 *     summary: Lister tous les factures
 *     tags: [Ventes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Liste des factures
 */
factureRouter.get('/pay/:id',authMiddleware,async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const factures = await FactureController.payer(parseInt(id!))
        res.status(200).send(factures)
    }else{
        res.status(400).send({errorMessage:"id must be a number."})
    }
})

/**
 * @swagger
 * /facture/send:
 *   post:
 *     summary: Envoyer une facture PDF par email
 *     description: >
 *       Reçoit un fichier PDF en pièce jointe (multipart/form-data)
 *       et l'envoie par email à l'adresse fournie.
 *       Le fichier temporaire est supprimé après l'envoi.
 *     tags:
 *       - Facture
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - facture
 *               - email
 *             properties:
 *               facture:
 *                 type: string
 *                 format: binary
 *                 description: Fichier PDF de la facture (max 10 MB)
 *               email:
 *                 type: string
 *                 format: email
 *                 example: client@exemple.com
 *                 description: Adresse email du destinataire
 *     responses:
 *       200:
 *         description: Facture envoyée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Facture envoyée par email avec succès.
 *       400:
 *         description: Fichier PDF ou email manquant
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Fichier PDF et email requis.
 *       401:
 *         description: Token JWT manquant ou invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Non autorisé.
 *       500:
 *         description: Erreur serveur lors de l'envoi de l'email
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Erreur lors de l'envoi de l'email."
 */
factureRouter.post('/send',authMiddleware,upload.single('facture'),async (req:Request,res:Response)=>{
   const file = req.file;
    const email = req.body.email as string;

    if (!file || !email) {
      return res.status(400).json({ message: 'Fichier PDF et email requis.' });
    }

    try {
      await sendEmailWithPdfAttachment({
        to: email,
        subject: 'Votre facture',
        pdfPath: file.path,             // chemin absolu du fichier temp
        pdfFilename: file.originalname, // nom d'origine : facture-REF.pdf
        bodyHtml: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px;
                      border: 1px solid #ddd; border-radius: 10px;">
            <h2 style="color: #04957d;">Votre facture</h2>
            <p>Bonjour,</p>
            <p>Veuillez trouver ci-joint votre facture. Merci pour votre confiance !</p>
          </div>
        `,
      });

      return res.status(200).json({ message: 'Facture envoyée par email avec succès.' });

    } catch (error) {
      console.error('Erreur envoi facture:', error);
      return res.status(500).json({ message: 'Erreur lors de l\'envoi de l\'email.' });

    } finally {
      // Nettoyage du fichier temporaire
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    }
  }
);


export default factureRouter
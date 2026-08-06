import { Router, type Request, type Response } from 'express';
import AuthController from '../../controller/Auth/AuthController.ts';
import { validateRegister, validateLogin } from '../../Middlewares/ValidationMiddleware.ts';
import { uploadRegisterFiles } from '../../Middlewares/uploadMiddleware.ts';
import { soumettreDemandeCompte } from '../../controller/admin/ClientAdminAccountController.ts';

const adminAccountRouter = Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - nomComplet
 *         - telephone
 *         - email
 *         - password
 *         - activite
 *         - adresse
 *         - acceptPolitique
 *         - acceptCGU
 *       properties:
 *         nomComplet:
 *           type: string
 *           example: "Boulangerie Dupont"
 *           description: Nom complet / raison sociale
 *         telephone:
 *           type: string
 *           example: "0340000000"
 *         email:
 *           type: string
 *           format: email
 *           example: "contact@dupont.mg"
 *         password:
 *           type: string
 *           format: password
 *           example: "Password123"
 *           description: Mot de passe (min 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre)
 *         activite:
 *           type: string
 *           example: "Commerce alimentaire"
 *         adresse:
 *           type: string
 *           example: "Lot II M 12, Antananarivo"
 *         logo:
 *           type: string
 *           format: binary
 *           description: "Facultatif — logo de l'entreprise"
 *         photoProfil:
 *           type: string
 *           format: binary
 *           description: "Facultatif — photo de profil"
 *         nif:
 *           type: string
 *         stat:
 *           type: string
 *         rc:
 *           type: string
 *         siteWeb:
 *           type: string
 *         description:
 *           type: string
 *         reseauxSociaux:
 *           type: string
 *         posteGerant:
 *           type: string
 *           example: "Gérant"
 *         salaireGerant:
 *           type: number
 *           example: 500000
 *         enfants:
 *           type: integer
 *           minimum: 0
 *         activationCnaps:
 *           type: boolean
 *         numCnaps:
 *           type: string
 *         montantPersonnel:
 *           type: number
 *         montantEntreprise:
 *           type: number
 *         activationIRSA:
 *           type: boolean
 *         montantIrsa:
 *           type: number
 *         acceptPolitique:
 *           type: boolean
 *           description: Doit être true
 *         acceptCGU:
 *           type: boolean
 *           description: Doit être true
 *
 *     RegisterResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: "Demande de compte soumise, en attente de validation"
 *
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: "jean.dupont@email.com"
 *         password:
 *           type: string
 *           format: password
 *           example: "Password123"
 *
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *           example: "Message d'erreur"
 */

/**
 * @swagger
 * /client/account/register:
 *   post:
 *     summary: Inscription d'un nouvel utilisateur (multipart/form-data — logo et photo de profil possibles)
 *     tags: [Client]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: Demande d'inscription soumise (en attente de validation)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RegisterResponse'
 *       400:
 *         description: Données invalides ou email déjà utilisé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Erreur serveur
 */
adminAccountRouter.post(
    '/account/register',
    uploadRegisterFiles,   // parse le multipart/form-data (fichiers + champs texte)
    validateRegister,      // valide et construit req.demandeCompte
    async (req: Request, res: Response) => {
        try {
            const demande = req.demandeCompte!;

            const result = await soumettreDemandeCompte({
                nomEntreprise: demande.nomComplet,
                emailEntreprise: demande.email,
                activite: demande.activite,
                nomGerant: demande.nomComplet,
                emailGerant: demande.email,
                mdp: demande.password,

                // sexe/situation/dateEmbauche/cin ne sont plus collectés par le
                // formulaire public simplifié → infoperso reste false ici.
                // (Ces champs pourront être complétés plus tard depuis le profil.)
                infoperso: false,

                enfants: demande.enfants ?? 0,
                posteGerant: demande.posteGerant,
                salaireGerant: demande.salaireGerant,

                activationCnaps: demande.activationCnaps,
                numCnaps: demande.numCnaps,
                montantPersonnel: demande.montantPersonnel,
                montantEntreprise: demande.montantEntreprise,

                activationIRSA: demande.activationIRSA,
                montantIrsa: demande.montantIrsa,

                // Coordonnées et infos complémentaires entreprise
                telephone: demande.telephone,
                adresse: demande.adresse,
                logo: demande.logo,
                photoProfil: demande.photoProfil,
                nif: demande.nif,
                stat: demande.stat,
                rc: demande.rc,
                siteWeb: demande.siteWeb,
                description: demande.description,
                reseauxSociaux: demande.reseauxSociaux,

                // Consentement RGPD
                acceptPolitique: demande.acceptPolitique,
                acceptCGU: demande.acceptCGU,
            });

            res.status(result.success ? 201 : 400).json(result);
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: 'Erreur serveur' });
        }
    }
);

export default adminAccountRouter;

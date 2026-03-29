import { Router, type Request, type Response } from 'express';
import AuthController from '../../controller/Auth/AuthController.ts';
import { validateRegister, validateLogin } from '../../Middlewares/ValidationMiddleware.ts';
import { soumettreDemandeCompte } from '../../controller/admin/ClientAdminAccountController.ts';

const adminAccountRouter = Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     CompanyData:
 *       type: object
 *       required:
 *         - nom_entreprise
 *         - email_entreprise
 *         - activite
 *       properties:
 *         nom_entreprise:
 *           type: string
 *           example: "Boulangerie Dupont"
 *           description: Nom de l'entreprise
 *         email_entreprise:
 *           type: string
 *           format: email
 *           example: "contact@dupont.mg"
 *           description: Email professionnel
 *         activite:
 *           type: string
 *           example: "Commerce alimentaire"
 *           description: Secteur d'activité
 *     ProfessionData:
 *       type: object
 *       required:
 *         - posteGerant
 *         - salaireGerant
 *       properties:
 *         posteGerant:
 *           type: string
 *           example: "Gérant"
 *           description: Poste du gérant dans l'entreprise
 *         salaireGerant:
 *           type: number
 *           example: 500000
 *           description: Salaire mensuel du gérant en Ariary
 *     
 *     OwnerData:
 *       type: object
 *       required:
 *         - nom
 *         - email
 *         - password
 *         - sexe
 *         - situation
 *         - dateEmbauche
 *         - cin
 *         - salaire
 *       properties:
 *         nom:
 *           type: string
 *           example: "Jean Dupont"
 *           description: Nom complet
 *         email:
 *           type: string
 *           format: email
 *           example: "jean.dupont@email.com"
 *           description: Email de connexion
 *         password:
 *           type: string
 *           format: password
 *           example: "Password123"
 *           description: Mot de passe (min 8 caractères)
 *         sexe:
 *           type: string
 *           enum: [HOMME, FEMME]
 *           example: "HOMME"
 *           description: Sexe
 *         situation:
 *           type: string
 *           enum: [CELIBATAIRE, MARIE, DIVORCE, VEUF]
 *           example: "MARIE"
 *           description: Situation familiale
 *         dateEmbauche:
 *           type: string
 *           format: date
 *           example: "2023-06-15"
 *           description: Date d'embauche
 *         enfants:
 *           type: integer
 *           minimum: 0
 *           example: 2
 *           description: Nombre d'enfants
 *         cin:
 *           type: string
 *           example: "10123456789"
 *           description: Numéro CIN
 *         salaire:
 *           type: number
 *           example: 500000
 *           description: Salaire mensuel en Ariary
 *         activationCnaps:
 *           type: boolean
 *           example: true
 *           description: Activer CNAPS
 *         numCnaps:
 *           type: string
 *           example: "CNAPS123456"
 *           description: Numéro CNAPS
 *         montantPersonnel:
 *           type: number
 *           example: 50000
 *           description: Montant personnel CNAPS
 *         montantEntreprise:
 *           type: number
 *           example: 100000
 *           description: Montant entreprise CNAPS
 *         activationIRSA:
 *           type: boolean
 *           example: true
 *           description: Activer IRSA
 *         montantIrsa:
 *           type: number
 *           example: 75000
 *           description: Montant IRSA
 *     
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - company
 *         - owner
 *       properties:
 *         company:
 *           $ref: '#/components/schemas/CompanyData'
 *         owner:
 *           $ref: '#/components/schemas/OwnerData'
 *         profession:
 *           $ref: '#/components/schemas/ProfessionData'
 *     
 *     RegisterResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: "Inscription réussie"
 *         data:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *               example: "user_1234567890"
 *             nom:
 *               type: string
 *               example: "Jean Dupont"
 *             email:
 *               type: string
 *               example: "jean.dupont@email.com"
 *             entreprise:
 *               type: string
 *               example: "Boulangerie Dupont"
 *             createdAt:
 *               type: string
 *               format: date-time
 *         token:
 *           type: string
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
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
 *     summary: Inscription d'un nouvel utilisateur
 *     tags: [Client]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: Inscription réussie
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
adminAccountRouter.post('/account/register', validateRegister, async (req:Request, res:Response) => {
    try {
        const demande = req.demandeCompte!;
        const result = await soumettreDemandeCompte({
            nomEntreprise: demande.nom_entreprise,
            emailEntreprise: demande.email_entreprise,
            activite: demande.activite,
            nomGerant: demande.nom,
            emailGerant: demande.email,
            mdp: demande.password,
            sexe: req.body.owner.sexe,
            situation: req.body.owner.situation,
            dateEmbauche: req.body.owner.dateEmbauche,
            enfants: req.body.owner.enfants,
            cin: req.body.owner.cin,
            salaireGerant: demande.salaireGerant,
            activationCnaps: req.body.owner.activationCnaps,
            numCnaps: req.body.owner.numCnaps,
            montantPersonnel: demande.montantPersonnel!,
            montantEntreprise: demande.montantEntreprise!,
            activationIRSA: req.body.owner.activationIRSA,
            montantIrsa: req.body.owner.montantIrsa,
            posteGerant: demande.posteGerant,
        });
        res.status(result.success ? 201 : 400).json(result);
    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});


export default adminAccountRouter;
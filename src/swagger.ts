// src/swagger.ts
import { format } from 'path';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API - SMART BUSINESS',
      version: '1.0.0',
      description: 'API complète des gestions dans SMART BUSINESS',
    },
    servers: [
      { url: 'http://localhost:3000/', description: 'Serveur dev' },
      { url: 'http://localhost:5000/', description: 'Serveur prod' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Entreprise: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            nom: { type: 'string' },
            email: { type: 'string' },
            activite: { type: 'string' },
            ref: { type: 'string' },
            idCompte: { type: 'integer' },
            abonnementActif: { type: 'Boolean' },
            essaiUtilise: { type: 'Boolean' }
          }
        },
        PostEntreprise: {
          type: 'object',
          properties: {
            nom: { type: 'string' },
            email: { type: 'string' },
            activite: { type: 'string' },
            ref: { type: 'string' },
          }
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            nom: { type: 'string' },
            email: { type: 'string' },
            mdp: { type: 'string' },
            matricule: { type: 'string' },
            cin: { type: 'string' },
            sexe: { type: 'string' , enum: ['HOMME', 'FEMME'] },
            situation: { type: 'string' , enum: ['MARIE', 'CELIBATAIRE'] },
            salaire: { type: 'integer' },
            idProfession: { type: 'integer' }
          }
        },
        UserPost: {
          type: 'object',
          required: ['nom', 'email'],
          properties: {
            nom: { type: 'string' },
            email: { type: 'string' },
            role: { type: 'string' },
            idProfession: { type: 'integer' },
            mdp: { type: 'string' }
          }
        },
        Admin: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            nom: { type: 'string' },
            email: { type: 'string' },
            mdp: { type: 'string' }
          }
        },
        AdminPost: {
          type: 'object',
          required: ['nom', 'email'],
          properties: {
            nom: { type: 'string' },
            email: { type: 'string' },
            mdp: { type: 'string' }
          }
        },
        Profession: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            poste: { type: 'string' },
            idEntreprise: { type: 'integer' },
            reference : {type: 'string'}
          }
        },
        ProfessionPost: {
          type: 'object',
          required: ['poste', 'salaire', 'idEntreprise'],
          properties: {
            poste: { type: 'string' },
            idEntreprise: { type: 'integer' }
          }
        },
        Vente: {
          type: 'object',
          properties: {
            produitId: { type: 'integer' },
            quantite: { type: 'integer' },
            ref: { type: 'string' },
            type: { type: 'string', enum: ['sortie'] },
            prixUnitaire: { type: 'integer' }
          }
        },
        TransactionPost: {
          type: 'object',
          required: ['produitId', 'quantite', 'type'],
          properties: {
            produitId: { type: 'integer' },
            quantite: { type: 'integer' },
            type: { type: 'string', enum: ['entrée', 'sortie'] },
            prixUnitaire: { type: 'integer' }
          }
        },
        CommandePost: {
          type: 'object',
          required: ['idProduit', 'quantite', "client", "datePaiement"],
          properties: {
            idProduit: { type: "number" },
            quantite: { type: "number" },
            client: {
              type: 'object',
              required: ['email'],
              properties: {
                nom: { type: "string" },
                email: { type: "string" },
                telephone: { type: "string" }
              }
            },
            datePaiement: { type: "string" }
          }
        },
        Authentications: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            idUser: { type: 'number' },
            ipAdress: { type: 'string' },
            userAgent: { type: 'String' },
            loginAt: { type: 'Date' },
            logoutAt: { type: 'Date' },
            token: { type: 'string' },
            success: { type: 'Boolean' }
          }
        },
        PostOffre: {
          type: 'object',
          required: ['duree', 'montant', 'services'],
          properties: {
            duree: { type: 'string', enum: ['MENSUELLE', "ANNUELLE"] },
            montant: { type: "number" },
            services: { type: "string" },
            formule: { type: 'string', enum: ['ESSAI', 'STANDART', 'ESSENTIEL', 'PREMIUM'] },
            nombreUtilisateurs: { type: 'number' }
          }
        },
        Offre: {
          type: 'object',
          properties: {
            duree: { type: 'string', enum: ['MENSUELLE', "ANNUELLE"] },
            montant: { type: "number" },
            services: { type: "string" },
            id: { type: "number" }
          }
        },
        Lecon: {
          type: 'object',
          properties: {
            id: { type: "number" },
            idFormation: { type: "number" },
            ordre: { type: "number" },
            format: { type: 'string', enum: ["TEXTE", "VIDEO", "IMAGE"] },
            contenuTexte: { type: "string" },
            urlVideo: { type: 'string' },
            urlImage: { type: 'string' }
          }
        },
        Compte: {
          type: 'object',
          properties: {
            id: { type: "number" },
            montant: { type: "number" },
            idEntreprise: { type: "number" },
            updatedIn: { type: "string" }
          }
        },
        Report: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            idEntreprise: { type: 'number' },
            typeReport: { type: "string", enum: ["FORMATION", "ABONNEMENT", "SIGNALEMENT"] },
            sent_at: { type: "string" },
            message: { type: "string" }
          }
        }
      }
    },
    security: [{ bearerAuth: [] }],
  },
  // Chemins EXACTS vers tes routes
  apis: [
    './src/router/*.route.ts',
    './src/router/**/*.route.ts',
    './src/routes/*.ts',
  ],
};

export const specs = swaggerJsdoc(options);
export const swaggerUiSetup = swaggerUi.setup(specs);
export const swaggerUiServe = swaggerUi.serve;
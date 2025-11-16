// src/swagger.ts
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
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas:{
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            nom: { type: 'string' },
            email: { type: 'string' },
            idProfession : { type: 'integer'}
          }
        },
        UserPost: {
          type: 'object',
          required: ['nom', 'email'],
          properties: {
            nom: { type: 'string' },
            email: { type: 'string' },
            role: { type: 'string' }
          }
        },
        Profession: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            poste: { type: 'string' },
            salaire: { type: 'integer' }
          }
        },
        ProfessionPost: {
          type: 'object',
          required: ['poste', 'salaire'],
          properties: {
            poste: { type: 'string' },
            salaire: { type: 'integer' }
          }
        },
        Vente: {
          type: 'object',
          properties: {
            produitId: { type: 'integer' },
            quantite: { type: 'integer' },
            ref:{type:'string'},
            type: { type: 'string', enum: ['sortie'] },
            prixUnitaire:{type:'integer'}
          }
        },
        TransactionPost: {
          type: 'object',
          required: ['produitId', 'quantite', 'type'],
          properties: {
            produitId: { type: 'integer' },
            quantite: { type: 'integer' },
            type: { type: 'string', enum: ['entrée', 'sortie'] },
            prixUnitaire:{type:'integer'}
          }
        },
        CommandePost: {
          type: 'object',
          required: ['client', 'produits'],
          properties: {
            client: { type: 'string' },
            produits: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  produitId: { type: 'integer' },
                  quantite: { type: 'integer' }
                }
              }
            }
          }
        }
      }
    },
    security: [{ bearerAuth: [] }],
  },
  // Chemins EXACTS vers tes routes
  apis: [
    './src/router/*.route.ts',   
    './src/router/**/*.route.ts',        // Tes routes
    './src/routes/*.ts',                // Si tu as d'autres
  ],
};

export const specs = swaggerJsdoc(options);
export const swaggerUiSetup = swaggerUi.setup(specs);
export const swaggerUiServe = swaggerUi.serve;
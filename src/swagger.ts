// src/swagger.ts
// import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi, { type SwaggerOptions } from 'swagger-ui-express';

const options:SwaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Gestion de Stock',
      version: '1.0.0',
      description: 'API complète de gestion de stock avec auth JWT',
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/routes/*.ts'], // Chemins vers tes routes
};

// export const specs = swaggerJsdoc(options);
export const swaggerUiSetup = swaggerUi.setup({options});
swaggerUi.generateHTML({options})
export const swaggerUiServe = swaggerUi.serve
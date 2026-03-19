import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'WhatsApp Backend API',
      version: '1.0.0',
      description:
        'Backend para envio de mensagens via WhatsApp Web (QR Code). Permite gerenciar contatos, campanhas e envio gradual de mensagens.',
      contact: {
        name: 'Suporte',
      },
    },
    servers: [{ url: env.APP_URL, description: 'Servidor atual' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);

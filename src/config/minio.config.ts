// src/config/minio.config.ts
import { Client } from 'minio';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Client MinIO configuré avec les variables d'environnement
 * Ce client sera utilisé par tous les services pour interagir avec MinIO
 */
export const minioClient = new Client({
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',
  port: parseInt(process.env.MINIO_PORT || '9000'),
  useSSL: process.env.MINIO_USE_SSL === 'true',
  accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
});

/**
 * Définition des buckets (conteneurs de fichiers)
 * Chaque type de fichier a son propre bucket pour une meilleure organisation
 */
export const BUCKETS = {
  VIDEOS: 'videos',
  IMAGES: 'images',
  DOCUMENTS: 'documents',
  CERTIFICATS: 'certificats',
};

/**
 * Configuration des politiques d'accès pour les buckets publics
 */
const getPublicPolicy = (bucketName: string) => ({
  Version: '2012-10-17',
  Statement: [
    {
      Effect: 'Allow',
      Principal: { AWS: ['*'] },
      Action: ['s3:GetObject'],
      Resource: [`arn:aws:s3:::${bucketName}/*`],
    },
  ],
});

/**
 * Fonction d'initialisation des buckets
 * Appelée au démarrage du serveur pour créer les buckets s'ils n'existent pas
 */
export const initializeBuckets = async () => {
  try {
    console.log('🚀 Initialisation des buckets MinIO...\n');

    for (const [key, bucket] of Object.entries(BUCKETS)) {
      try {
        const exists = await minioClient.bucketExists(bucket);

        if (!exists) {
          await minioClient.makeBucket(bucket, 'us-east-1');
          console.log(`✅ Bucket créé: ${bucket}`);

          // Appliquer une politique publique pour miniatures et images
          if (bucket === BUCKETS.IMAGES) {
            const policy = getPublicPolicy(bucket);
            await minioClient.setBucketPolicy(bucket, JSON.stringify(policy));
            console.log(`🔓 Politique publique appliquée: ${bucket}`);
          } else {
            console.log(`🔒 Bucket privé: ${bucket}`);
          }
        } else {
          console.log(`ℹ️  Bucket existant: ${bucket}`);
        }
      } catch (bucketError) {
        console.error(`❌ Erreur avec le bucket ${bucket}:`, bucketError);
        // Continue avec les autres buckets même si un échoue
      }
    }

    console.log('\n✅ Initialisation des buckets terminée\n');
  } catch (error) {
    console.error('❌ Erreur critique lors de l\'initialisation des buckets:', error);
    throw error;
  }
};

/**
 * Fonction helper pour vérifier la connexion à MinIO
 */
export const testMinioConnection = async (): Promise<boolean> => {
  try {
    await minioClient.listBuckets();
    console.log('✅ Connexion MinIO établie avec succès');
    return true;
  } catch (error) {
    console.error('❌ Impossible de se connecter à MinIO:', error);
    return false;
  }
};
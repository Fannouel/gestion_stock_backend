// src/services/minio.service.ts
import { minioClient, BUCKETS } from '../config/minio.config.ts';
import { generateFileName } from '../config/multer.config.ts';
import { type BucketItem, type BucketItemStat , CopyConditions} from 'minio';

/**
 * Interface pour le résultat d'un upload
 */
export interface UploadResult {
  fileName: string;
  fileUrl: string;
  bucket: string;
  size: number;
  mimetype: string;
}

/**
 * Interface pour les statistiques de fichier étendues
 */
export interface FileStats {
  size: number;
  etag: string;
  lastModified: Date;
  metaData: Record<string, string>;
}

/**
 * Type pour les noms de buckets valides
 */
export type BucketName = typeof BUCKETS[keyof typeof BUCKETS];

/**
 * Service MinIO pour gérer tous les uploads de fichiers
 * Utilise les fichiers en mémoire (Buffer) fournis par Multer
 */
export class MinioService {
  /**
   * Upload un fichier vers MinIO
   * 
   * @param file - Fichier Multer (contient buffer, originalname, mimetype, size)
   * @param bucketName - Nom du bucket où uploader
   * @param customFileName - Nom personnalisé (optionnel, sinon génère automatiquement)
   * @returns Informations sur le fichier uploadé
   */
  static async uploadFile(
    file: Express.Multer.File,
    bucketName: string,
    customFileName?: string
  ): Promise<UploadResult> {
    try {
      // Générer un nom unique si non fourni
      const fileName: string = customFileName || generateFileName(file.originalname);
      console.log()

      // Vérifier que le bucket existe
      const bucketExists: boolean = await minioClient.bucketExists(bucketName);
      if (!bucketExists) {
        throw new Error(`Le bucket "${bucketName}" n'existe pas`);
      }

      // Métadonnées du fichier
      const metaData: Record<string, string> = {
        'Content-Type': file.mimetype,
        'X-Original-Name': file.originalname,
      };

      // Upload vers MinIO
      await minioClient.putObject(
        bucketName,
        fileName,
        file.buffer,
        file.size,
        metaData
      );

      // Générer l'URL du fichier
      const fileUrl: string = await this.getFileUrl(bucketName, fileName);

      console.log(`✅ Fichier uploadé: ${fileName} dans ${bucketName}`);

      return {
        fileName,
        fileUrl,
        bucket: bucketName,
        size: file.size,
        mimetype: file.mimetype,
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      console.error('❌ Erreur lors de l\'upload vers MinIO:', error);
      throw new Error(`Échec de l'upload: ${errorMessage}`);
    }
  }

  /**
   * Upload une vidéo vers le bucket videos
   */
  static async uploadVideo(file: Express.Multer.File): Promise<UploadResult> {
    return this.uploadFile(file, BUCKETS.VIDEOS);
  }

  /**
   * Upload une image vers le bucket images
   */
  static async uploadImage(file: Express.Multer.File): Promise<UploadResult> {
    console.log({fileToUpload:file})
    return this.uploadFile(file, BUCKETS.IMAGES);
  }

  /**
   * Upload un document vers le bucket documents
   */
  static async uploadDocument(file: Express.Multer.File): Promise<UploadResult> {
    return this.uploadFile(file, BUCKETS.DOCUMENTS);
  }

  /**
   * Upload une miniature vers le bucket miniatures
   */
  static async uploadMiniature(file: Express.Multer.File): Promise<UploadResult> {
    return this.uploadFile(file, BUCKETS.IMAGES);
  }

  /**
   * Supprime un fichier de MinIO
   * 
   * @param bucketName - Nom du bucket
   * @param fileName - Nom du fichier à supprimer
   */
  static async deleteFile(bucketName: string, fileName: string): Promise<void> {
    try {
      await minioClient.removeObject(bucketName, fileName);
      console.log(`🗑️  Fichier supprimé: ${fileName} de ${bucketName}`);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      console.error('❌ Erreur lors de la suppression:', error);
      throw new Error(`Échec de la suppression: ${errorMessage}`);
    }
  }

  /**
   * Génère une URL présignée (temporaire) pour accéder à un fichier privé
   * 
   * @param bucketName - Nom du bucket
   * @param fileName - Nom du fichier
   * @param expiry - Durée de validité en secondes (défaut: 24h)
   * @returns URL temporaire
   */
  static async getPresignedUrl(
    bucketName: string,
    fileName: string,
    expiry: number = 24 * 60 * 60
  ): Promise<string> {
    try {
      const url: string = await minioClient.presignedGetObject(bucketName, fileName, expiry);
      return url;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      console.error('❌ Erreur lors de la génération de l\'URL:', error);
      throw new Error(`Échec de la génération d'URL: ${errorMessage}`);
    }
  }

  /**
   * Génère l'URL publique ou présignée d'un fichier
   * 
   * @param bucketName - Nom du bucket
   * @param fileName - Nom du fichier
   * @returns URL du fichier
   */
  static async getFileUrl(bucketName: string, fileName: string): Promise<string> {
    // Pour les buckets publics, retourner l'URL directe
    if (bucketName === BUCKETS.IMAGES) {
      const endpoint: string = process.env.MINIO_ENDPOINT || 'localhost';
      const port: string = process.env.MINIO_PORT || '9000';
      const protocol: string = process.env.MINIO_USE_SSL === 'true' ? 'https' : 'http';
      return `${protocol}://${endpoint}:${port}/${bucketName}/${fileName}`;
    }

    // Pour les buckets privés, générer une URL présignée
    return this.getPresignedUrl(bucketName, fileName);
  }

  /**
   * Liste tous les fichiers d'un bucket
   * 
   * @param bucketName - Nom du bucket
   * @param prefix - Préfixe pour filtrer (optionnel)
   * @returns Liste des noms de fichiers
   */
  static async listFiles(bucketName: string, prefix?: string): Promise<string[]> {
    try {
      const stream = minioClient.listObjects(bucketName, prefix, true);
      const files: string[] = [];

      return new Promise<string[]>((resolve, reject) => {
        stream.on('data', (obj: BucketItem) => {
          if (obj.name) {
            files.push(obj.name);
          }
        });
        stream.on('error', (err: Error) => {
          reject(err);
        });
        stream.on('end', () => {
          resolve(files);
        });
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      console.error('❌ Erreur lors du listage des fichiers:', error);
      throw new Error(`Échec du listage: ${errorMessage}`);
    }
  }

  /**
   * Vérifie si un fichier existe
   * 
   * @param bucketName - Nom du bucket
   * @param fileName - Nom du fichier
   * @returns true si le fichier existe
   */
  static async fileExists(bucketName: string, fileName: string): Promise<boolean> {
    try {
      await minioClient.statObject(bucketName, fileName);
      return true;
    } catch (error: unknown) {
      return false;
    }
  }

  /**
   * Récupère les statistiques d'un fichier
   * 
   * @param bucketName - Nom du bucket
   * @param fileName - Nom du fichier
   * @returns Métadonnées du fichier
   */
  static async getFileStats(bucketName: string, fileName: string): Promise<FileStats> {
    try {
      const stats: BucketItemStat = await minioClient.statObject(bucketName, fileName);
      
      return {
        size: stats.size,
        etag: stats.etag,
        lastModified: stats.lastModified,
        metaData: stats.metaData as Record<string, string>,
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      console.error('❌ Erreur lors de la récupération des stats:', error);
      throw new Error(`Fichier introuvable: ${errorMessage}`);
    }
  }

  /**
   * Récupère le contenu d'un fichier sous forme de Buffer
   * 
   * @param bucketName - Nom du bucket
   * @param fileName - Nom du fichier
   * @returns Buffer contenant le fichier
   */
  static async getFile(bucketName: string, fileName: string): Promise<Buffer> {
    try {
      const stream = await minioClient.getObject(bucketName, fileName);
      const chunks: Buffer[] = [];

      return new Promise<Buffer>((resolve, reject) => {
        stream.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        });
        stream.on('error', (err: Error) => {
          reject(err);
        });
        stream.on('end', () => {
          resolve(Buffer.concat(chunks));
        });
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      console.error('❌ Erreur lors de la récupération du fichier:', error);
      throw new Error(`Échec de la récupération: ${errorMessage}`);
    }
  }

  /**
   * Copie un fichier d'un bucket à un autre
   * 
   * @param sourceBucket - Bucket source
   * @param sourceFileName - Nom du fichier source
   * @param destBucket - Bucket destination
   * @param destFileName - Nom du fichier destination (optionnel)
   */
  static async copyFile(
    sourceBucket: string,
    sourceFileName: string,
    destBucket: string,
    destFileName?: string
  ): Promise<void> {
    try {
      const copyConditions = new CopyConditions();
      const finalDestFileName: string = destFileName || sourceFileName;

      await minioClient.copyObject(
        destBucket,
        finalDestFileName,
        `/${sourceBucket}/${sourceFileName}`,
        copyConditions
      );

      console.log(`📋 Fichier copié: ${sourceFileName} → ${finalDestFileName}`);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      console.error('❌ Erreur lors de la copie:', error);
      throw new Error(`Échec de la copie: ${errorMessage}`);
    }
  }

  /**
   * Supprime plusieurs fichiers d'un bucket
   * 
   * @param bucketName - Nom du bucket
   * @param fileNames - Liste des noms de fichiers à supprimer
   * @returns Nombre de fichiers supprimés
   */
  static async deleteMultipleFiles(
    bucketName: string,
    fileNames: string[]
  ): Promise<number> {
    try {
      let deletedCount = 0;

      for (const fileName of fileNames) {
        try {
          await this.deleteFile(bucketName, fileName);
          deletedCount++;
        } catch (error) {
          console.error(`⚠️  Impossible de supprimer ${fileName}:`, error);
        }
      }

      console.log(`🗑️  ${deletedCount}/${fileNames.length} fichiers supprimés`);
      return deletedCount;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      console.error('❌ Erreur lors de la suppression multiple:', error);
      throw new Error(`Échec de la suppression multiple: ${errorMessage}`);
    }
  }
}

export default MinioService;
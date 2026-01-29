// src/config/multer.config.ts
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

/**
 * Stockage en mémoire (RAM) au lieu du disque
 * Les fichiers sont stockés dans un Buffer, ce qui permet un upload direct vers MinIO
 * sans créer de fichiers temporaires
 */
export const memoryStorage = multer.memoryStorage();

/**
 * Filtre pour les images
 * Vérifie le type MIME du fichier et accepte uniquement les formats d'image supportés
 */
const imageFilter = (req: any, file: Express.Multer.File, cb: any) => {
  const allowedMimes = [
    'image/jpeg',  // .jpg, .jpeg
    'image/png',   // .png
    'image/gif',   // .gif
    'image/webp',  // .webp (format moderne, plus léger)
  ];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true); // Accepter le fichier
  } else {
    cb(new Error(`Format d'image non supporté. Formats acceptés: ${allowedMimes.join(', ')}`), false);
  }
};

/**
 * Filtre pour les vidéos
 */
const videoFilter = (req: any, file: Express.Multer.File, cb: any) => {
  const allowedMimes = [
    'video/mp4',   // .mp4 (le plus universel)
    'video/webm',  // .webm (format web moderne)
    'video/ogg',   // .ogg, .ogv
  ];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Format vidéo non supporté. Formats acceptés: ${allowedMimes.join(', ')}`), false);
  }
};

/**
 * Filtre pour les documents
 */
const documentFilter = (req: any, file: Express.Multer.File, cb: any) => {
  const allowedMimes = [
    'application/pdf',  // .pdf
    'application/msword',  // .doc (ancien format Word)
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',  // .docx
  ];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Format de document non supporté. Formats acceptés: PDF, DOC, DOCX`), false);
  }
};

/**
 * Configuration Multer pour les images
 * Limite: 5MB par fichier
 */
export const uploadImage = multer({
  storage: memoryStorage,
  fileFilter: imageFilter,
  limits: { 
    fileSize: 5 * 1024 * 1024, // 5MB en octets
    files: 1, // Un seul fichier à la fois
  },
});

/**
 * Configuration Multer pour les vidéos
 * Limite: 100MB par fichier (peut être augmenté selon vos besoins)
 */
export const uploadVideo = multer({
  storage: memoryStorage,
  fileFilter: videoFilter,
  limits: { 
    fileSize: 100 * 1024 * 1024, // 100MB
    files: 1,
  },
});

/**
 * Configuration Multer pour les documents
 * Limite: 10MB par fichier
 */
export const uploadDocument = multer({
  storage: memoryStorage,
  fileFilter: documentFilter,
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1,
  },
});

/**
 * Génère un nom de fichier unique pour éviter les conflits
 * Format: uuid-v4 + extension originale
 * Exemple: "a1b2c3d4-e5f6-7890-abcd-ef1234567890.jpg"
 * 
 * @param originalName - Nom original du fichier uploadé
 * @returns Nom unique généré
 */
export const generateFileName = (originalName: string): string => {
  const ext = path.extname(originalName); // Extraire l'extension (.jpg, .mp4, etc.)
  const uuid = uuidv4(); // Générer un identifiant unique
  return `${uuid}${ext}`;
};

/**
 * Configuration Multer générique pour tout type de fichier
 * Utile pour des cas particuliers
 */
export const uploadAny = multer({
  storage: memoryStorage,
  limits: { 
    fileSize: 50 * 1024 * 1024, // 50MB
    files: 5, // Maximum 5 fichiers
  },
});

/**
 * Helper pour valider manuellement un fichier
 * Utile si vous voulez valider dans le contrôleur plutôt qu'avec un filtre
 */
export const validateFileType = (file: Express.Multer.File, allowedTypes: string[]): boolean => {
  return allowedTypes.includes(file.mimetype);
};

/**
 * Helper pour obtenir l'extension d'un fichier
 */
export const getFileExtension = (filename: string): string => {
  return path.extname(filename).toLowerCase();
};

/**
 * Helper pour formater la taille d'un fichier
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};
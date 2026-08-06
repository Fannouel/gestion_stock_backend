// src/middlewares/uploadMiddleware.ts
import type { Request, Response, NextFunction } from 'express';
import formidable from 'formidable';
import path from 'path';
import fs from 'fs';

// Configuration du dossier temporaire
const TEMP_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'temp');

// Dossier permanent pour les fichiers liés aux entreprises (logo, photo de profil)
const ENTREPRISE_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'entreprises');

// Créer le dossier temporaire s'il n'existe pas
const ensureTempDir = () => {
  if (!fs.existsSync(TEMP_UPLOAD_DIR)) {
    fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });
  }
};

const ensureEntrepriseDir = () => {
  if (!fs.existsSync(ENTREPRISE_UPLOAD_DIR)) {
    fs.mkdirSync(ENTREPRISE_UPLOAD_DIR, { recursive: true });
  }
};

// Type normalisé pour les fichiers uploadés, compatible avec ce qu'attend
// ValidationMiddleware.ts (une propriété .path, comme avec multer)
export interface NormalizedUploadedFile {
  path: string;
  originalFilename: string | null;
  mimetype: string | null;
  size: number;
}

export type NormalizedFiles = Record<string, NormalizedUploadedFile[]>;

declare global {
  namespace Express {
    interface Request {
      files?: NormalizedFiles;
    }
  }
}

// Middleware pour uploader un fichier unique
export const uploadSingle = (fieldName: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    ensureTempDir();

    const form = formidable({
      uploadDir: TEMP_UPLOAD_DIR,
      keepExtensions: true,
      maxFileSize: 100 * 1024 * 1024, // 100 MB
      filename: (name, ext, part, form) => {
        const timestamp = Date.now();
        const random = Math.round(Math.random() * 1e9);
        return `${fieldName}_${timestamp}_${random}${ext}`;
      },
    });

    form.parse(req, (err: any, fields: any, files: any) => {
      if (err) {
        console.error('Erreur formidable:', err);
        return res.status(400).json({
          error: 'Erreur lors de l\'upload du fichier',
          details: err.message
        });
      }

      const uploadedFile = files[fieldName];
      if (uploadedFile && !Array.isArray(uploadedFile)) {
        (req as any).uploadedFile = uploadedFile;
      }

      Object.keys(fields).forEach(key => {
        const value = fields[key];
        if (value && !Array.isArray(value)) {
          (req.body as any)[key] = value;
        } else if (value && Array.isArray(value)) {
          (req.body as any)[key] = value[0];
        }
      });

      next();
    });
  };
};

// Middleware pour uploader avec validation de type
export const uploadWithValidation = (fieldName: string, type: 'video' | 'image' | 'document') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    ensureTempDir();

    const allowedTypes = {
      video: ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo'],
      image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      document: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    };

    const form = formidable({
      uploadDir: TEMP_UPLOAD_DIR,
      keepExtensions: true,
      maxFileSize: 100 * 1024 * 1024,
      filter: (part) => {
        if (part.name === fieldName) {
          return allowedTypes[type].includes(part.mimetype || '');
        }
        return true;
      },
    });

    form.parse(req, (err: any, fields: any, files: any) => {
      if (err) {
        console.error('Erreur formidable:', err);
        return res.status(400).json({
          error: `Erreur lors de l'upload du ${type}`,
          details: err.message
        });
      }

      const uploadedFile = files[fieldName];
      if (uploadedFile && !Array.isArray(uploadedFile)) {
        if (!allowedTypes[type].includes(uploadedFile.mimetype || '')) {
          if (fs.existsSync(uploadedFile.filepath)) {
            fs.unlinkSync(uploadedFile.filepath);
          }
          return res.status(400).json({
            error: `Type de fichier non autorisé. Types acceptés: ${allowedTypes[type].join(', ')}`
          });
        }
        (req as any).uploadedFile = uploadedFile;
      }

      Object.keys(fields).forEach(key => {
        const value = fields[key];
        if (value && !Array.isArray(value)) {
          (req.body as any)[key] = value;
        } else if (value && Array.isArray(value)) {
          (req.body as any)[key] = value[0];
        }
      });

      next();
    });
  };
};

// ============================================================
// NOUVEAU — pour /client/account/register
// Deux fichiers optionnels : logo et photoProfil, tous deux images.
// Construit req.files sous une forme normalisée { champ: [{ path, ... }] }
// pour que ValidationMiddleware.ts reste inchangé (il lit files?.logo?.[0]?.path).
// ============================================================
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const REGISTER_FILE_FIELDS = ['logo', 'photoProfil'];

export const uploadRegisterFiles = (req: Request, res: Response, next: NextFunction) => {
  ensureEntrepriseDir();

  const form = formidable({
    uploadDir: ENTREPRISE_UPLOAD_DIR,
    keepExtensions: true,
    maxFileSize: 5 * 1024 * 1024, // 5 Mo par fichier — ce sont des images, pas des vidéos
    multiples: false, // un seul fichier par champ nommé
    filename: (_name, ext, part) => {
      const timestamp = Date.now();
      const random = Math.round(Math.random() * 1e9);
      return `${part.name}_${timestamp}_${random}${ext}`;
    },
    filter: (part) => {
      // Les champs non listés (logo/photoProfil) passent tels quels (texte).
      // Seuls les champs fichiers nommés sont filtrés par mimetype.
      if (part.name && REGISTER_FILE_FIELDS.includes(part.name)) {
        return ALLOWED_IMAGE_TYPES.includes(part.mimetype || '');
      }
      return true;
    },
  });

  form.parse(req, (err: any, fields: any, files: any) => {
    if (err) {
      console.error('Erreur formidable (register):', err);
      return res.status(400).json({
        success: false,
        message: 'Erreur lors de l\'upload des fichiers',
        errors: [err.message]
      });
    }

    // Reconstruit req.body à partir des champs texte (fields peut contenir
    // des tableaux à un élément selon la version de formidable)
    req.body = req.body || {};
    Object.keys(fields).forEach((key) => {
      const value = fields[key];
      req.body[key] = Array.isArray(value) ? value[0] : value;
    });

    // Reconstruit req.files sous forme normalisée { champ: [{ path, ... }] }
    const normalizedFiles: NormalizedFiles = {};
    REGISTER_FILE_FIELDS.forEach((field) => {
      const raw = files[field];
      if (!raw) return;

      const file = Array.isArray(raw) ? raw[0] : raw;
      if (!file) return;

      normalizedFiles[field] = [{
        path: file.filepath,
        originalFilename: file.originalFilename ?? null,
        mimetype: file.mimetype ?? null,
        size: file.size ?? 0,
      }];
    });

    req.files = normalizedFiles;
    next();
  });
};

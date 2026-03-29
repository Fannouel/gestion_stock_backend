// src/middlewares/uploadMiddleware.ts
import type { Request, Response, NextFunction } from 'express';
import formidable from 'formidable';
import path from 'path';
import fs from 'fs';

// Configuration du dossier temporaire
const TEMP_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'temp');

// Créer le dossier temporaire s'il n'existe pas
const ensureTempDir = () => {
  if (!fs.existsSync(TEMP_UPLOAD_DIR)) {
    fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });
  }
};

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

      // Ajouter le fichier uploadé au req
      const uploadedFile = files[fieldName];
      if (uploadedFile && !Array.isArray(uploadedFile)) {
        (req as any).uploadedFile = uploadedFile;
      }

      // Ajouter les champs au req.body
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
        // Vérifier le type de fichier
        if (!allowedTypes[type].includes(uploadedFile.mimetype || '')) {
          // Supprimer le fichier temporaire
          if (fs.existsSync(uploadedFile.filepath)) {
            fs.unlinkSync(uploadedFile.filepath);
          }
          return res.status(400).json({
            error: `Type de fichier non autorisé. Types acceptés: ${allowedTypes[type].join(', ')}`
          });
        }
        (req as any).uploadedFile = uploadedFile;
      }

      // Ajouter les champs au req.body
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
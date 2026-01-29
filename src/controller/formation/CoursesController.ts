import { PrismaClient } from '../../generated/prisma/index.js';
import { type Request, type Response } from 'express';
import MinioService from '../../services/minio.service.ts';
import {BUCKETS} from '../../config/minio.config.ts'

const prisma = new PrismaClient();

// --- CRUD for Lecon ---

export const getAllLecons = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idFormation } = req.params;
    if (!idFormation) {
      res.status(400).json({ error: 'idFormation manquant' });
      return;
    }
    const lecons = await prisma.lecon.findMany({
      where: { idFormation: parseInt(idFormation) },
      include: {
        paragraphes: true, // Inclure les paragraphes si nécessaire
      },
    });
    res.status(200).json(lecons);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la requête.' });
  }
};

export const getLeconById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const lecon = await prisma.lecon.findUnique({
      where: { id: parseInt(id!) },
      include: {
        paragraphes: true,
      },
    });
    if (!lecon) {
      res.status(404).json({ error: 'Leçon introuvable.' });
      return;
    }
    res.status(200).json(lecon);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Erreur serveur interne.' });
  }
};

export const createLecon = async (req: Request, res: Response): Promise<void> => {
  try {
    const { titre, contenuTexte, idFormation, ordre, format } = req.body;
    
    // Vérifier si un fichier vidéo est uploadé
    let fichierVideo = null;
    if (req.file) {
      // Uploader la vidéo vers MinIO
      const uploadResult = await MinioService.uploadVideo(req.file);
      fichierVideo = uploadResult.fileUrl; // Stocker l'URL de la vidéo
    }

    const lecon = await prisma.lecon.create({
      data: {
        titre,
        contenuTexte,
        idFormation: parseInt(idFormation),
        ordre,
        urlVideo:fichierVideo,
        format // Ajouter le chemin/URL de la vidéo
      },
    });

    res.status(201).json({
      success: true,
      data: lecon,
      message: 'Leçon créée avec succès' + (req.file ? ' (avec vidéo uploadée)' : ''),
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const updateLecon = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { titre, contenuTexte, fichierVideo } = req.body;
    
    // Récupérer l'ancienne leçon pour vérifier si on doit supprimer l'ancienne vidéo
    const oldLecon = await prisma.lecon.findUnique({
      where: { id: parseInt(id!) },
    });

    // Gérer l'upload d'une nouvelle vidéo si présente
    let newVideoUrl = fichierVideo;
    if (req.file) {
      // Uploader la nouvelle vidéo
      const uploadResult = await MinioService.uploadVideo(req.file);
      newVideoUrl = uploadResult.fileUrl;

      // Supprimer l'ancienne vidéo de MinIO si elle existe
      if (oldLecon?.urlVideo) {
        const oldFileName = oldLecon.urlVideo.split('/').pop();
        if (oldFileName) {
          try {
            await MinioService.deleteFile(BUCKETS.VIDEOS, oldFileName);
            console.log(`✅ Ancienne vidéo supprimée: ${oldFileName}`);
          } catch (deleteError) {
            console.warn(`⚠️ Impossible de supprimer l'ancienne vidéo: ${deleteError}`);
          }
        }
      }
    }

    const lecon = await prisma.lecon.update({
      where: { id: parseInt(id!) },
      data: {
        titre,
        contenuTexte,
        urlVideo: newVideoUrl,
      },
    });

    res.status(200).json({
      success: true,
      data: lecon,
      message: 'Leçon mise à jour avec succès',
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const deleteLecon = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    // Récupérer la leçon pour supprimer le fichier associé
    const lecon = await prisma.lecon.findUnique({
      where: { id: parseInt(id!) },
    });

    // Supprimer le fichier vidéo de MinIO si il existe
    if (lecon?.urlVideo) {
      const fileName = lecon.urlVideo.split('/').pop();
      if (fileName) {
        try {
          await MinioService.deleteFile(BUCKETS.VIDEOS, fileName);
          console.log(`✅ Vidéo supprimée de MinIO: ${fileName}`);
        } catch (deleteError) {
          console.warn(`⚠️ Impossible de supprimer la vidéo de MinIO: ${deleteError}`);
        }
      }
    }

    // Supprimer les paragraphes associés
    await prisma.paragraphe.deleteMany({
      where: { idLecon: parseInt(id!) },
    });

    // Supprimer la leçon
    await prisma.lecon.delete({
      where: { id: parseInt(id!) },
    });

    res.status(204).send();
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// --- CRUD for Paragraphe ---

export const getAllParagraphes = async (req: Request, res: Response): Promise<void> => {
  try {
    const paragraphes = await prisma.paragraphe.findMany({
      include: {
        lecon: {
          select: {
            titre: true,
          },
        },
      },
    });
    res.status(200).json(paragraphes);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const getParagrapheById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const paragraphe = await prisma.paragraphe.findUnique({
      where: { id: parseInt(id!) },
      include: {
        lecon: {
          select: {
            titre: true,
            idFormation: true,
          },
        },
      },
    });
    if (!paragraphe) {
      res.status(404).json({ error: 'Paragraphe not found' });
      return;
    }
    res.status(200).json(paragraphe);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const createParagraphe = async (req: Request, res: Response): Promise<void> => {
  try {
    const { titre, contenu, idLecon } = req.body;
    
    // Vérifier si un fichier image ou document est uploadé
    let fichierMedia = null;
    if (req.file) {
      // Déterminer le type de fichier et uploader vers le bon bucket
      if (req.file.mimetype.startsWith('image/')) {
        const uploadResult = await MinioService.uploadImage(req.file);
        fichierMedia = uploadResult.fileUrl;
      } else if (req.file.mimetype.startsWith('video/')) {
        const uploadResult = await MinioService.uploadVideo(req.file);
        fichierMedia = uploadResult.fileUrl;
      } else if (req.file.mimetype.startsWith('application/')) {
        const uploadResult = await MinioService.uploadDocument(req.file);
        fichierMedia = uploadResult.fileUrl;
      } else {
        // Fallback: upload générique
        const uploadResult = await MinioService.uploadFile(req.file, BUCKETS.DOCUMENTS);
        fichierMedia = uploadResult.fileUrl;
      }
    }

    const paragraphe = await prisma.paragraphe.create({
      data: {
        titre,
        texte:contenu,
        idLecon: parseInt(idLecon),
        fichierMedia: fichierMedia!, // Ajouter le chemin/URL du média
      },
    });

    res.status(201).json({
      success: true,
      data: paragraphe,
      message: 'Paragraphe créé avec succès' + (req.file ? ' (avec média uploadé)' : ''),
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const updateParagraphe = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { titre, contenu, fichierMedia } = req.body;
    
    // Récupérer l'ancien paragraphe
    const oldParagraphe = await prisma.paragraphe.findUnique({
      where: { id: parseInt(id!) },
    });

    // Gérer l'upload d'un nouveau média si présent
    let newMediaUrl = fichierMedia;
    if (req.file) {
      // Uploader le nouveau fichier
      let bucketName = BUCKETS.DOCUMENTS;
      if (req.file.mimetype.startsWith('image/')) {
        bucketName = BUCKETS.IMAGES;
      } else if (req.file.mimetype.startsWith('video/')) {
        bucketName = BUCKETS.VIDEOS;
      }
      
      const uploadResult = await MinioService.uploadFile(req.file, bucketName);
      newMediaUrl = uploadResult.fileUrl;

      // Supprimer l'ancien fichier si il existe
      if (oldParagraphe?.fichierMedia) {
        const oldFileName = oldParagraphe.fichierMedia.split('/').pop();
        if (oldFileName) {
          try {
            // Essayer de détecter le bucket de l'ancien fichier
            const oldBucket = oldParagraphe.fichierMedia.includes('/images/') 
              ? BUCKETS.IMAGES 
              : oldParagraphe.fichierMedia.includes('/videos/') 
                ? BUCKETS.VIDEOS 
                : BUCKETS.DOCUMENTS;
            
            await MinioService.deleteFile(oldBucket, oldFileName);
            console.log(`✅ Ancien média supprimé: ${oldFileName}`);
          } catch (deleteError) {
            console.warn(`⚠️ Impossible de supprimer l'ancien média: ${deleteError}`);
          }
        }
      }
    }

    const paragraphe = await prisma.paragraphe.update({
      where: { id: parseInt(id!) },
      data: {
        titre,
        texte:contenu,
        fichierMedia: newMediaUrl,
      },
    });

    res.status(200).json({
      success: true,
      data: paragraphe,
      message: 'Paragraphe mis à jour avec succès',
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const deleteParagraphe = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    // Récupérer le paragraphe pour supprimer le fichier associé
    const paragraphe = await prisma.paragraphe.findUnique({
      where: { id: parseInt(id!) },
    });

    // Supprimer le fichier média de MinIO si il existe
    if (paragraphe?.fichierMedia) {
      const fileName = paragraphe.fichierMedia.split('/').pop();
      if (fileName) {
        try {
          // Détecter le bucket du fichier
          const bucket = paragraphe.fichierMedia.includes('/images/') 
            ? BUCKETS.IMAGES 
            : paragraphe.fichierMedia.includes('/videos/') 
              ? BUCKETS.VIDEOS 
              : BUCKETS.DOCUMENTS;
          
          await MinioService.deleteFile(bucket, fileName);
          console.log(`✅ Média supprimé de MinIO: ${fileName}`);
        } catch (deleteError) {
          console.warn(`⚠️ Impossible de supprimer le média de MinIO: ${deleteError}`);
        }
      }
    }

    await prisma.paragraphe.delete({
      where: { id: parseInt(id!) },
    });

    res.status(204).send();
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
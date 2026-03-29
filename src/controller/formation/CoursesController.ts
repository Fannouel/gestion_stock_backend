import { PrismaClient } from '../../generated/prisma/index.js';
import { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';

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
        paragraphes: true,
      },
      orderBy: { ordre: 'asc' }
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
    const { titre, contenuTexte, idFormation, ordre, format = "TEXTE" } = req.body;
    
    console.log('Request body:', req.body);
    console.log('Uploaded file:', (req as any).file);

    let fichierVideo = null;
    let fichierImage = null;
    
    // Récupérer le fichier uploadé (ajouté par multer)
    const uploadedFile = (req as any).file;
    
    if (uploadedFile && format === 'VIDEO') {
      // Multer already saved the file, just store the path
      fichierVideo = '/' + uploadedFile.path.replace(/\\/g, '/');
      console.log('Video saved at:', fichierVideo);
    } else if (uploadedFile && format === 'IMAGE') {
      fichierImage = '/' + uploadedFile.path.replace(/\\/g, '/');
      console.log('Image saved at:', fichierImage);
    }

    const lecon = await prisma.lecon.create({
      data: {
        titre,
        contenuTexte: format === 'TEXTE' ? contenuTexte : null,
        idFormation: parseInt(idFormation),
        ordre: parseInt(ordre),
        format,
        urlVideo: fichierVideo,
        urlImage: fichierImage,
      },
    });

    res.status(201).json({
      success: true,
      data: lecon,
      message: 'Leçon créée avec succès' + (uploadedFile ? ' (avec fichier uploadé)' : ''),
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const updateLecon = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { titre, contenuTexte, format } = req.body;
    
    // Récupérer l'ancienne leçon
    const oldLecon = await prisma.lecon.findUnique({
      where: { id: parseInt(id!) },
    });

    if (!oldLecon) {
      res.status(404).json({ error: 'Leçon non trouvée' });
      return;
    }

    let fichierVideo = oldLecon?.urlVideo;
    let fichierImage = oldLecon?.urlImage;
    
    // Gérer l'upload d'un nouveau fichier
    const uploadedFile = (req as any).file;
    if (uploadedFile) {
      try {
        if (format === 'VIDEO') {
          // Store the new video path
          fichierVideo = '/' + uploadedFile.path.replace(/\\/g, '/');
          
          // Supprimer l'ancienne vidéo
          if (oldLecon?.urlVideo) {
            const oldPath = path.join(process.cwd(), oldLecon.urlVideo);
            if (fs.existsSync(oldPath)) {
              fs.unlinkSync(oldPath);
            }
          }
          fichierImage = null;
        } else if (format === 'IMAGE') {
          // Store the new image path
          fichierImage = '/' + uploadedFile.path.replace(/\\/g, '/');
          
          // Supprimer l'ancienne image
          if (oldLecon?.urlImage) {
            const oldPath = path.join(process.cwd(), oldLecon.urlImage);
            if (fs.existsSync(oldPath)) {
              fs.unlinkSync(oldPath);
            }
          }
          fichierVideo = null;
        }
      } catch (uploadError) {
        console.error('Erreur sauvegarde fichier:', uploadError);
      }
    }

    const updateData: any = {
      titre,
      contenuTexte: format === 'TEXTE' ? contenuTexte : null,
      format,
    };
    
    if (fichierVideo !== undefined) {
      updateData.urlVideo = fichierVideo;
    }
    if (fichierImage !== undefined) {
      updateData.urlImage = fichierImage;
    }

    const lecon = await prisma.lecon.update({
      where: { id: parseInt(id!) },
      data: updateData,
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
    
    // Récupérer la leçon
    const lecon = await prisma.lecon.findUnique({
      where: { id: parseInt(id!) },
    });

    // Supprimer les fichiers associés
    if (lecon?.urlVideo) {
      const filePath = path.join(process.cwd(), lecon.urlVideo);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    
    if (lecon?.urlImage) {
      const filePath = path.join(process.cwd(), lecon.urlImage);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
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
    
    let fichierMedia = null;
    
    // Récupérer le fichier uploadé (ajouté par multer)
    const uploadedFile = (req as any).file;
    
    if (uploadedFile) {
      fichierMedia = '/' + uploadedFile.path.replace(/\\/g, '/');
      console.log('Media saved at:', fichierMedia);
    }

    const paragraphe = await prisma.paragraphe.create({
      data: {
        titre,
        texte: contenu,
        idLecon: parseInt(idLecon),
        fichierMedia: fichierMedia || '',
      },
    });

    res.status(201).json({
      success: true,
      data: paragraphe,
      message: 'Paragraphe créé avec succès' + (uploadedFile ? ' (avec média uploadé)' : ''),
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const updateParagraphe = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { titre, contenu } = req.body;
    
    // Récupérer l'ancien paragraphe
    const oldParagraphe = await prisma.paragraphe.findUnique({
      where: { id: parseInt(id!) },
    });

    if (!oldParagraphe) {
      res.status(404).json({ error: 'Paragraphe non trouvé' });
      return;
    }

    let fichierMedia = oldParagraphe?.fichierMedia;
    
    // Gérer l'upload d'un nouveau média
    const uploadedFile = (req as any).file;
    if (uploadedFile) {
      try {
        // Store the new media path
        fichierMedia = '/' + uploadedFile.path.replace(/\\/g, '/');

        // Supprimer l'ancien fichier
        if (oldParagraphe?.fichierMedia) {
          const oldPath = path.join(process.cwd(), oldParagraphe.fichierMedia);
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        }
      } catch (uploadError) {
        console.error('Erreur sauvegarde média:', uploadError);
      }
    }

    const paragraphe = await prisma.paragraphe.update({
      where: { id: parseInt(id!) },
      data: {
        titre,
        texte: contenu,
        fichierMedia: fichierMedia || '',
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
    
    // Récupérer le paragraphe
    const paragraphe = await prisma.paragraphe.findUnique({
      where: { id: parseInt(id!) },
    });

    // Supprimer le fichier média
    if (paragraphe?.fichierMedia) {
      const filePath = path.join(process.cwd(), paragraphe.fichierMedia);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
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
import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { Publication, PublicationFile } from '../models/Publication';
import { logAudit } from '../utils/auditLogger';
import { isValidObjectId } from '../utils/queryUtils';

const MAX_STORED_PDF_BYTES = 14 * 1024 * 1024; // 14 MB (safe inside MongoDB 16 MB BSON limit)

export const getPublicPublications = async (_req: Request, res: Response) => {
  try {
    const items = await Publication.find({ isPublished: true }).sort({ orderIndex: 1, createdAt: -1 });
    return res.status(200).json({ success: true, data: items });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllPublicationsAdmin = async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const items = await Publication.find().sort({ orderIndex: 1, createdAt: -1 });
    return res.status(200).json({ success: true, data: items });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createPublication = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, edition, description, coverImageUrl, pdfUrl, pageCount, orderIndex, isPublished } = req.body;
    if (!String(title || '').trim()) {
      return res.status(400).json({ success: false, message: 'Publication title is required' });
    }

    const pub = await Publication.create({
      title: String(title).trim(),
      edition: String(edition || '').trim(),
      description: String(description || '').trim(),
      coverImageUrl: String(coverImageUrl || '').trim(),
      pdfUrl: String(pdfUrl || '').trim(),
      hasStoredPdf: false,
      pageCount: Number(pageCount) || 0,
      orderIndex: Number(orderIndex) || 0,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
    });

    await logAudit(req, 'CREATE', 'publications', (pub._id as any).toString(), { title: pub.title });
    return res.status(201).json({ success: true, data: pub });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePublication = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid publication ID' });
    }

    const { title, edition, description, coverImageUrl, pdfUrl, pageCount, orderIndex, isPublished } = req.body;
    const updateData: any = {};
    if (title !== undefined) updateData.title = String(title).trim();
    if (edition !== undefined) updateData.edition = String(edition).trim();
    if (description !== undefined) updateData.description = String(description).trim();
    if (coverImageUrl !== undefined) updateData.coverImageUrl = String(coverImageUrl).trim();
    if (pdfUrl !== undefined) {
      updateData.pdfUrl = String(pdfUrl).trim();
      if (!String(pdfUrl).includes(`/publications/${id}/pdf`)) {
        updateData.hasStoredPdf = false;
      }
    }
    if (pageCount !== undefined) updateData.pageCount = Number(pageCount) || 0;
    if (orderIndex !== undefined) updateData.orderIndex = Number(orderIndex) || 0;
    if (isPublished !== undefined) updateData.isPublished = Boolean(isPublished);

    const updated = await Publication.findByIdAndUpdate(id, updateData, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Publication not found' });
    }

    await logAudit(req, 'UPDATE', 'publications', id, { title: updated.title });
    return res.status(200).json({ success: true, data: updated });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const uploadPublicationPdf = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid publication ID' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a PDF file' });
    }
    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ success: false, message: 'Only PDF files are allowed' });
    }
    if (req.file.size > MAX_STORED_PDF_BYTES) {
      return res.status(400).json({
        success: false,
        message: 'PDF exceeds 14 MB free database limit. Please compress under 14 MB or paste an external PDF link.',
      });
    }

    const pub = await Publication.findById(id);
    if (!pub) {
      return res.status(404).json({ success: false, message: 'Publication not found' });
    }

    await PublicationFile.findOneAndUpdate(
      { publicationId: pub._id },
      {
        publicationId: pub._id,
        filename: req.file.originalname || 'magazine.pdf',
        contentType: 'application/pdf',
        sizeBytes: req.file.size,
        data: req.file.buffer,
      },
      { upsert: true, new: true }
    );

    const relativeApiPdfPath = `/publications/${id}/pdf`;
    pub.hasStoredPdf = true;
    pub.pdfUrl = relativeApiPdfPath;
    await pub.save();

    await logAudit(req, 'UPDATE', 'publications', id, { action: 'upload_pdf', sizeBytes: req.file.size });
    return res.status(200).json({ success: true, data: pub });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const extractGoogleDriveFileId = (url: string): string | null => {
  const clean = String(url || '').trim();
  const fileMatch = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch?.[1]) return fileMatch[1];
  const idMatch = clean.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i);
  if (idMatch?.[1]) return idMatch[1];
  return null;
};

export const streamPublicationPdf = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid publication ID' });
    }

    const isDownload = req.query.download === '1';

    const fileDoc = await PublicationFile.findOne({ publicationId: id });
    if (fileDoc && fileDoc.data) {
      const safeName = (fileDoc.filename || 'ieee-magazine.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', String(fileDoc.sizeBytes || fileDoc.data.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader(
        'Content-Disposition',
        `${isDownload ? 'attachment' : 'inline'}; filename="${safeName}"`
      );
      return res.send(fileDoc.data);
    }

    const pub = await Publication.findById(id);
    const driveId = pub?.pdfUrl ? extractGoogleDriveFileId(pub.pdfUrl) : null;
    if (!pub || !driveId) {
      return res.status(404).json({ success: false, message: 'PDF file not found' });
    }

    const candidates = [
      `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}`,
      `https://drive.usercontent.google.com/download?id=${encodeURIComponent(driveId)}&export=download&confirm=t`,
    ];

    let pdfBuffer: Buffer | null = null;
    for (const candidateUrl of candidates) {
      const driveRes = await fetch(candidateUrl, { redirect: 'follow' });
      if (!driveRes.ok) continue;
      const buf = Buffer.from(await driveRes.arrayBuffer());
      if (buf.subarray(0, 4).toString('ascii') === '%PDF') {
        pdfBuffer = buf;
        break;
      }
    }

    if (!pdfBuffer) {
      return res.status(502).json({
        success: false,
        message: 'Could not fetch PDF from Google Drive. Ensure the file is shared as "Anyone with the link → Viewer".',
      });
    }

    const safeTitle = (pub.title || 'ieee-magazine').replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', String(pdfBuffer.length));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader(
      'Content-Disposition',
      `${isDownload ? 'attachment' : 'inline'}; filename="${safeTitle}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const trackPublicationRead = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid publication ID' });
    }
    const updated = await Publication.findByIdAndUpdate(
      id,
      { $inc: { readCount: 1 } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Publication not found' });
    }
    return res.status(200).json({ success: true, data: { readCount: updated.readCount } });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const trackPublicationDownload = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid publication ID' });
    }
    const updated = await Publication.findByIdAndUpdate(
      id,
      { $inc: { downloadCount: 1 } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Publication not found' });
    }
    return res.status(200).json({ success: true, data: { downloadCount: updated.downloadCount } });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePublication = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid publication ID' });
    }
    const deleted = await Publication.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Publication not found' });
    }
    await PublicationFile.deleteOne({ publicationId: id });
    await logAudit(req, 'DELETE', 'publications', id, { title: deleted.title });
    return res.status(200).json({ success: true, message: 'Publication deleted' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { ResearchPaper } from '../models/ResearchPaper';
import { logAudit } from '../utils/auditLogger';
import { escapeRegex, isValidObjectId } from '../utils/queryUtils';

export const getPublicPapers = async (req: Request, res: Response) => {
  try {
    const { year, search } = req.query;
    const filter: any = { isPublished: true };
    if (year !== undefined && String(year).trim() !== '') {
      const parsedYear = Number(year);
      if (!Number.isInteger(parsedYear)) {
        return res.status(400).json({ success: false, message: 'Year filter must be a valid integer' });
      }
      filter.year = parsedYear;
    }
    if (search && String(search).trim()) {
      const safeSearch = escapeRegex(String(search).trim());
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { authors: { $regex: safeSearch, $options: 'i' } },
        { venue: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const papers = await ResearchPaper.find(filter).sort({ year: -1, createdAt: -1 });
    return res.status(200).json({ success: true, data: papers });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllPapers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const papers = await ResearchPaper.find().sort({ year: -1, createdAt: -1 });
    return res.status(200).json({ success: true, data: papers });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createPaper = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, authors, venue, year, abstract, paperUrl, doi, isPublished } = req.body;

    const cleanedAuthors = (Array.isArray(authors) ? authors : [authors])
      .map((a: any) => String(a || '').trim())
      .filter(Boolean);
    const parsedYear = Number(year);
    if (!title?.trim() || cleanedAuthors.length === 0 || !venue?.trim() || !Number.isInteger(parsedYear)) {
      return res.status(400).json({
        success: false,
        message: 'Title, at least one author, venue, and valid numeric year are required',
      });
    }

    const paper = await ResearchPaper.create({
      title: title.trim(),
      authors: cleanedAuthors,
      venue: venue.trim(),
      year: parsedYear,
      abstract: abstract || '',
      paperUrl: paperUrl || '',
      doi: doi || '',
      isPublished: isPublished !== undefined ? isPublished : true,
    });

    await logAudit(req, 'CREATE', 'research_papers', (paper._id as any).toString(), { title });

    return res.status(201).json({
      success: true,
      message: 'Research paper published successfully',
      data: paper,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePaper = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Research paper not found' });
    }
    const { title, authors, venue, year, abstract, paperUrl, doi, isPublished } = req.body;

    const paper = await ResearchPaper.findById(id);
    if (!paper) {
      return res.status(404).json({ success: false, message: 'Research paper not found' });
    }

    if (authors !== undefined) {
      const cleanedAuthors = (Array.isArray(authors) ? authors : [authors])
        .map((a: any) => String(a || '').trim())
        .filter(Boolean);
      if (cleanedAuthors.length === 0) {
        return res.status(400).json({ success: false, message: 'At least one author is required' });
      }
      paper.authors = cleanedAuthors;
    }

    if (year !== undefined && year !== '') {
      const parsedYear = Number(year);
      if (!Number.isInteger(parsedYear)) {
        return res.status(400).json({ success: false, message: 'Year must be a valid integer' });
      }
      paper.year = parsedYear;
    }

    if (title) paper.title = title.trim();
    if (venue) paper.venue = venue.trim();
    if (abstract !== undefined) paper.abstract = abstract;
    if (paperUrl !== undefined) paper.paperUrl = paperUrl;
    if (doi !== undefined) paper.doi = doi;
    if (isPublished !== undefined) paper.isPublished = isPublished;

    await paper.save();
    await logAudit(req, 'UPDATE', 'research_papers', id, { title: paper.title });

    return res.status(200).json({
      success: true,
      message: 'Research paper updated',
      data: paper,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePaper = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Research paper not found' });
    }
    const paper = await ResearchPaper.findById(id);
    if (!paper) {
      return res.status(404).json({ success: false, message: 'Research paper not found' });
    }

    await ResearchPaper.findByIdAndDelete(id);
    await logAudit(req, 'DELETE', 'research_papers', id, { title: paper.title });

    return res.status(200).json({
      success: true,
      message: 'Research paper removed',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


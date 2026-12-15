import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { ResearchPaper } from '../models/ResearchPaper';
import { logAudit } from '../utils/auditLogger';
import { escapeRegex, isValidObjectId } from '../utils/queryUtils';

export const getPublicPapers = async (req: Request, res: Response) => {
  try {
    const { year, search } = req.query;
    const filter: any = {
      isPublished: true,
      $or: [{ status: 'approved' }, { status: { $exists: false } }],
    };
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

const formatCrossrefDate = (dateParts?: number[][]): string => {
  const parts = dateParts?.[0];
  if (!Array.isArray(parts) || parts.length === 0) return '';
  const [y, m, d] = parts;
  if (!y) return '';
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  if (d && m && months[m - 1]) return `${d} ${months[m - 1]} ${y}`;
  if (m && months[m - 1]) return `${months[m - 1]} ${y}`;
  return String(y);
};

export const lookupPaperByDoiOrUrl = async (req: Request, res: Response) => {
  try {
    const rawDoi = String(req.query.doi || '').trim();
    const rawUrl = String(req.query.url || '').trim();

    let doiMatch = rawDoi.match(/10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/)?.[0] || '';
    if (!doiMatch && rawUrl) {
      doiMatch = rawUrl.match(/10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/)?.[0] || '';
    }

    let work: any = null;

    if (doiMatch) {
      const crRes = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doiMatch)}`, {
        headers: { 'User-Agent': 'IEEE-STB-KIET-Portal/1.0 (mailto:ieee_stb@kiet.edu)' },
      });
      if (crRes.ok) {
        const crJson: any = await crRes.json();
        work = crJson?.message || null;
      }
    } else if (rawUrl) {
      const docIdMatch = rawUrl.match(/ieeexplore\.ieee\.org\/(?:abstract\/)?document\/(\d+)/i);
      const docId = docIdMatch?.[1];
      if (docId) {
        const searchRes = await fetch(
          `https://api.crossref.org/works?query=${encodeURIComponent(docId)}&filter=prefix:10.1109&rows=1`,
          { headers: { 'User-Agent': 'IEEE-STB-KIET-Portal/1.0 (mailto:ieee_stb@kiet.edu)' } }
        );
        if (searchRes.ok) {
          const searchJson: any = await searchRes.json();
          const candidate = searchJson?.message?.items?.[0];
          if (candidate && (String(candidate.DOI || '').includes(docId) || String(candidate.URL || '').includes(docId))) {
            work = candidate;
            doiMatch = candidate.DOI || '';
          }
        }
      }
    }

    if (!work) {
      return res.status(404).json({
        success: false,
        message: 'Could not auto-fetch metadata from Crossref. Please enter the DOI (e.g. 10.1109/...) or fill details manually below.',
      });
    }

    const authorsList: string[] = Array.isArray(work.author)
      ? work.author
          .map((a: any) => [a.given, a.family].filter(Boolean).join(' ').trim())
          .filter(Boolean)
      : [];

    const isbns: string[] = Array.isArray(work.ISBN) ? work.ISBN : [];
    const pubDateStr =
      formatCrossrefDate(work['published-online']?.['date-parts']) ||
      formatCrossrefDate(work['published-print']?.['date-parts']) ||
      formatCrossrefDate(work.issued?.['date-parts']) ||
      formatCrossrefDate(work.created?.['date-parts']);

    const confDateStr = formatCrossrefDate(work.event?.start?.['date-parts']);
    const resolvedDoi = work.DOI || doiMatch;
    const docIdFromDoi = resolvedDoi ? resolvedDoi.split('.').pop() : '';
    const inferredXploreUrl =
      rawUrl && rawUrl.includes('ieeexplore.ieee.org')
        ? rawUrl
        : work.URL && String(work.URL).includes('ieeexplore.ieee.org')
        ? work.URL
        : docIdFromDoi && /^\d+$/.test(docIdFromDoi)
        ? `https://ieeexplore.ieee.org/document/${docIdFromDoi}`
        : work.URL || '';

    return res.status(200).json({
      success: true,
      data: {
        title: Array.isArray(work.title) ? work.title[0] || '' : work.title || '',
        authors: authorsList.join(', '),
        publishedIn: Array.isArray(work['container-title'])
          ? work['container-title'][0] || work.event?.name || ''
          : work['container-title'] || work.event?.name || '',
        publisher: work.publisher || 'IEEE',
        doi: resolvedDoi || '',
        paperUrl: inferredXploreUrl,
        conferenceDate: confDateStr || '',
        ieeeXploreDate: pubDateStr || '',
        electronicIsbn: isbns[0] || '',
        podIsbn: isbns[1] || '',
        conferenceLocation: work.event?.location || '',
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Lookup failed' });
  }
};

export const submitPublicPaper = async (req: Request, res: Response) => {
  try {
    const {
      title,
      authors,
      publishedIn,
      conferenceDate,
      ieeeXploreDate,
      doi,
      publisher,
      electronicIsbn,
      podIsbn,
      conferenceLocation,
      paperUrl,
      department,
      submittedByEmail,
    } = req.body;

    const email = String(submittedByEmail || '').trim().toLowerCase();

    if (!email.endsWith('@kiet.edu')) {
      return res.status(400).json({
        success: false,
        message: 'Only valid KIET college email addresses (@kiet.edu) are allowed to submit papers.',
      });
    }
    if (!String(department || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please select your KIET department.',
      });
    }

    const cleanedAuthors = (Array.isArray(authors) ? authors : String(authors || '').split(','))
      .map((a: any) => String(a || '').trim())
      .filter(Boolean);

    if (!String(title || '').trim() || cleanedAuthors.length === 0 || !String(publishedIn || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Paper title, at least one author, and "Published in" conference/journal name are required.',
      });
    }

    const cleanUrl = String(paperUrl || '').trim();
    if (!/^https:\/\/.+/.test(cleanUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid HTTPS IEEE Xplore URL (e.g. https://ieeexplore.ieee.org/document/11766091).',
      });
    }

    if (!String(doi || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'DOI is required (e.g. 10.1109/ICSIT70359.2026.11766091).',
      });
    }

    const yearMatch = String(conferenceDate || ieeeXploreDate || doi || '').match(/\b(19|20)\d{2}\b/);
    const parsedYear = yearMatch ? Number(yearMatch[0]) : new Date().getFullYear();

    const paper = await ResearchPaper.create({
      title: String(title).trim(),
      authors: cleanedAuthors,
      venue: String(publishedIn).trim(),
      publishedIn: String(publishedIn).trim(),
      year: parsedYear,
      conferenceDate: String(conferenceDate || '').trim(),
      ieeeXploreDate: String(ieeeXploreDate || '').trim(),
      doi: String(doi).trim(),
      publisher: String(publisher || 'IEEE').trim(),
      electronicIsbn: String(electronicIsbn || '').trim(),
      podIsbn: String(podIsbn || '').trim(),
      conferenceLocation: String(conferenceLocation || '').trim(),
      paperUrl: cleanUrl,
      department: String(department).trim(),
      submittedByEmail: email,
      status: 'pending',
      isPublished: false,
    });

    return res.status(201).json({
      success: true,
      message: 'Research paper submitted for review! It will appear on the website once approved by the admin team.',
      data: paper,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const reviewPaper = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid research paper ID' });
    }
    const { status } = req.body;
    if (status !== 'approved' && status !== 'rejected') {
      return res.status(400).json({ success: false, message: 'Status must be "approved" or "rejected"' });
    }

    const paper = await ResearchPaper.findByIdAndUpdate(
      id,
      {
        status,
        isPublished: status === 'approved',
        reviewedBy: req.user?.email || 'admin',
        reviewedAt: new Date(),
      },
      { new: true }
    );

    if (!paper) {
      return res.status(404).json({ success: false, message: 'Research paper not found' });
    }

    await logAudit(req, 'UPDATE', 'research_papers', id, { action: `review:${status}`, title: paper.title });
    return res.status(200).json({ success: true, data: paper });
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


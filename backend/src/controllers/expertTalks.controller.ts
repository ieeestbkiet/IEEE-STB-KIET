import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { ExpertTalk } from '../models/ExpertTalk';
import { cloudinary } from '../config/cloudinary';
import { logAudit } from '../utils/auditLogger';
import { isValidObjectId } from '../utils/queryUtils';

const VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i;

/**
 * Derives a first-frame JPEG poster URL from a Cloudinary video URL when no custom cover is set.
 */
export const deriveCloudinaryPoster = (videoUrl: string): string => {
  const clean = videoUrl.trim();
  const marker = '/video/upload/';
  if (!clean.includes('res.cloudinary.com') || !clean.includes(marker)) return '';
  const [prefix, rest] = clean.split(marker);
  const replacedExt = rest.replace(VIDEO_EXT_REGEX, '.jpg');
  const jpgRest = replacedExt === rest ? `${rest}.jpg` : replacedExt;
  return `${prefix}${marker}so_1,f_jpg,q_auto/${jpgRest}`;
};

export const getPublicExpertTalks = async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const talks = await ExpertTalk.find({ isVisible: true }).sort({ orderIndex: 1, createdAt: 1 });
    return res.status(200).json({ success: true, data: talks });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllExpertTalks = async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const talks = await ExpertTalk.find().sort({ orderIndex: 1, createdAt: 1 });
    return res.status(200).json({ success: true, data: talks });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getVideoUploadSignature = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const isAllowed =
      req.user?.isSuperAdmin ||
      Boolean((req.user?.role?.permissions as any)?.expert_talks?.create) ||
      Boolean((req.user?.role?.permissions as any)?.expert_talks?.edit);

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: permission required to upload Expert Talk videos.',
      });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return res.status(200).json({
        success: true,
        data: { mode: 'backend_fallback' },
      });
    }

    const timestamp = Math.round(Date.now() / 1000);
    const folder = 'ieee-stb/expert-talks';
    const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, apiSecret);

    return res.status(200).json({
      success: true,
      data: {
        mode: 'cloudinary',
        cloudName,
        apiKey,
        timestamp,
        signature,
        folder,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createExpertTalk = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      title,
      guestName,
      guestDesignation,
      topic,
      videoUrl,
      thumbnailUrl,
      durationLabel,
      durationSeconds,
      orderIndex,
      isVisible,
    } = req.body;

    if (!title?.trim() || !guestName?.trim() || !videoUrl?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Title, guest name, and video URL are required',
      });
    }

    const resolvedVideoUrl = String(videoUrl).trim();
    const resolvedThumb = String(thumbnailUrl || '').trim() || deriveCloudinaryPoster(resolvedVideoUrl);

    const talk = await ExpertTalk.create({
      title: String(title).trim(),
      guestName: String(guestName).trim(),
      guestDesignation: String(guestDesignation || '').trim(),
      topic: String(topic || '').trim(),
      videoUrl: resolvedVideoUrl,
      thumbnailUrl: resolvedThumb,
      durationLabel: String(durationLabel || '').trim(),
      durationSeconds: Number(durationSeconds || 0),
      orderIndex: Number(orderIndex ?? 0),
      isVisible: isVisible !== undefined ? Boolean(isVisible) : true,
    });

    await logAudit(req, 'CREATE', 'expert_talks', (talk._id as any).toString(), {
      title: talk.title,
      guestName: talk.guestName,
    });

    return res.status(201).json({
      success: true,
      message: 'Expert Talk created successfully',
      data: talk,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateExpertTalk = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Expert Talk not found' });
    }
    const {
      title,
      guestName,
      guestDesignation,
      topic,
      videoUrl,
      thumbnailUrl,
      durationLabel,
      durationSeconds,
      orderIndex,
      isVisible,
    } = req.body;

    const talk = await ExpertTalk.findById(id);
    if (!talk) {
      return res.status(404).json({ success: false, message: 'Expert Talk not found' });
    }

    if (title !== undefined) talk.title = String(title).trim();
    if (guestName !== undefined) talk.guestName = String(guestName).trim();
    if (guestDesignation !== undefined) talk.guestDesignation = String(guestDesignation).trim();
    if (topic !== undefined) talk.topic = String(topic).trim();
    if (videoUrl !== undefined) talk.videoUrl = String(videoUrl).trim();
    if (thumbnailUrl !== undefined) {
      talk.thumbnailUrl = String(thumbnailUrl).trim() || deriveCloudinaryPoster(talk.videoUrl);
    } else if (videoUrl !== undefined && !talk.thumbnailUrl) {
      talk.thumbnailUrl = deriveCloudinaryPoster(talk.videoUrl);
    }
    if (durationLabel !== undefined) talk.durationLabel = String(durationLabel).trim();
    if (durationSeconds !== undefined) talk.durationSeconds = Number(durationSeconds || 0);
    if (orderIndex !== undefined) talk.orderIndex = Number(orderIndex);
    if (isVisible !== undefined) talk.isVisible = Boolean(isVisible);

    await talk.save();
    await logAudit(req, 'UPDATE', 'expert_talks', id, {
      title: talk.title,
      guestName: talk.guestName,
    });

    return res.status(200).json({
      success: true,
      message: 'Expert Talk updated successfully',
      data: talk,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteExpertTalk = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Expert Talk not found' });
    }
    const talk = await ExpertTalk.findById(id);
    if (!talk) {
      return res.status(404).json({ success: false, message: 'Expert Talk not found' });
    }

    await ExpertTalk.findByIdAndDelete(id);
    await logAudit(req, 'DELETE', 'expert_talks', id, {
      title: talk.title,
      guestName: talk.guestName,
    });

    return res.status(200).json({
      success: true,
      message: 'Expert Talk removed successfully',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

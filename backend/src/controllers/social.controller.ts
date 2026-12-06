import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { SocialPost } from '../models/SocialPost';
import { logAudit } from '../utils/auditLogger';
import { clampPositiveInt, isValidObjectId, parseValidDate } from '../utils/queryUtils';

export const getPublicSocialPosts = async (req: Request, res: Response) => {
  try {
    const { limit } = req.query;
    const query = SocialPost.find({ isPublished: true }).sort({ postedAt: -1 });
    if (limit !== undefined && String(limit).trim() !== '') {
      query.limit(clampPositiveInt(limit, 50, 1, 200));
    }

    const posts = await query.exec();
    return res.status(200).json({ success: true, data: posts });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllSocialPosts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const posts = await SocialPost.find().sort({ postedAt: -1 });
    return res.status(200).json({ success: true, data: posts });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createSocialPost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { caption, imageUrl, postUrl, platform, postedAt, isPublished } = req.body;

    if (!caption || !imageUrl || !postUrl) {
      return res.status(400).json({
        success: false,
        message: 'Caption, imageUrl, and postUrl are required',
      });
    }

    const parsedPostedAt = postedAt ? parseValidDate(postedAt) : new Date();
    if (!parsedPostedAt) {
      return res.status(400).json({ success: false, message: 'Invalid postedAt date provided' });
    }

    const post = await SocialPost.create({
      caption: caption.trim(),
      imageUrl,
      postUrl: postUrl.trim(),
      platform: platform || 'instagram',
      postedAt: parsedPostedAt,
      isPublished: isPublished !== undefined ? isPublished : true,
    });

    await logAudit(req, 'CREATE', 'social_posts', (post._id as any).toString(), {
      platform: post.platform,
      caption: post.caption.substring(0, 40),
    });

    return res.status(201).json({
      success: true,
      message: 'Social media post created successfully',
      data: post,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateSocialPost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Social post not found' });
    }
    const { caption, imageUrl, postUrl, platform, postedAt, isPublished } = req.body;

    const post = await SocialPost.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Social post not found' });
    }

    if (postedAt !== undefined && postedAt) {
      const parsedPostedAt = parseValidDate(postedAt);
      if (!parsedPostedAt) {
        return res.status(400).json({ success: false, message: 'Invalid postedAt date provided' });
      }
      post.postedAt = parsedPostedAt;
    }

    if (caption) post.caption = caption.trim();
    if (imageUrl) post.imageUrl = imageUrl;
    if (postUrl) post.postUrl = postUrl.trim();
    if (platform) post.platform = platform;
    if (isPublished !== undefined) post.isPublished = isPublished;

    await post.save();
    await logAudit(req, 'UPDATE', 'social_posts', id, { platform: post.platform });

    return res.status(200).json({
      success: true,
      message: 'Social post updated successfully',
      data: post,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteSocialPost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Social post not found' });
    }
    const post = await SocialPost.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Social post not found' });
    }

    await SocialPost.findByIdAndDelete(id);
    await logAudit(req, 'DELETE', 'social_posts', id, { platform: post.platform });

    return res.status(200).json({
      success: true,
      message: 'Social post removed',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


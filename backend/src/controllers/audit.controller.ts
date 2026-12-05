import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { AuditLog } from '../models/AuditLog';
import { clampPositiveInt } from '../utils/queryUtils';

export const getAuditLogs = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { section, action, page = 1, limit = 50 } = req.query;
    const filter: any = {};
    if (section) filter.section = section;
    if (action) filter.action = action;

    const pageNum = clampPositiveInt(page, 1, 1, 10000);
    const limitNum = clampPositiveInt(limit, 50, 1, 200);
    const skip = (pageNum - 1) * limitNum;
    const [logs, total] = await Promise.all([
      AuditLog.find(filter).sort({ timestamp: -1 }).skip(skip).limit(limitNum),
      AuditLog.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { Participation } from '../models/Participation';
import { MembershipRecord } from '../models/MembershipRecord';
import { Member } from '../models/Member';

export const getMyCertificates = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const participations = await Participation.find({ userId: req.user._id })
      .populate('eventId', 'title eventDate venue mode coverImage')
      .sort({ createdAt: -1 });

    let membershipRecord: any = await MembershipRecord.findOne({
      $or: [{ userId: req.user._id }, { userEmail: req.user.email.toLowerCase() }],
    });

    if (!membershipRecord) {
      const memberDoc = await Member.findOne({ email: req.user.email.toLowerCase() });
      if (memberDoc) {
        membershipRecord = {
          userName: memberDoc.name,
          userEmail: memberDoc.email,
          membershipId: memberDoc.membershipId || `IEEE-${memberDoc._id.toString().slice(-6).toUpperCase()}`,
          designation: memberDoc.designation,
          status: memberDoc.isActive ? 'active' : 'suspended',
          startDate: memberDoc.createdAt,
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        };
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        certificates: [],
        participations,
        membershipRecord,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const rejectRemovedCertificateFeature = (_req: Request | AuthenticatedRequest, res: Response) =>
  res.status(410).json({
    success: false,
    message: 'Certificate issuance has been removed and replaced by Connect with Team.',
  });

export const verifyCertificate = rejectRemovedCertificateFeature;
export const getAllCertificates = rejectRemovedCertificateFeature;
export const issueCertificate = rejectRemovedCertificateFeature;
export const deleteCertificate = rejectRemovedCertificateFeature;

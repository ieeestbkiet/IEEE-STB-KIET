import { Schema, model, Document, Types } from 'mongoose';

export type EmailAudienceType =
  | 'kietians'
  | 'students_kiet'
  | 'both_kiet_lists'
  | 'all_members'
  | 'core_members'
  | 'custom';

export type EmailDeliveryMethod = 'smtp' | 'gmail_draft' | 'test_preview';

export interface IEmailCampaign extends Document {
  subject: string;
  textBody: string;
  htmlBody: string;
  audienceType: EmailAudienceType;
  toAddresses: string[];
  senderEmail: string;
  deliveryMethod: EmailDeliveryMethod;
  status: 'sent' | 'draft_opened' | 'test_sent' | 'failed';
  errorMessage?: string;
  createdBy?: Types.ObjectId;
  createdByName: string;
  createdByEmail: string;
  createdAt: Date;
  updatedAt: Date;
}

const EmailCampaignSchema = new Schema<IEmailCampaign>(
  {
    subject: { type: String, required: true, trim: true },
    textBody: { type: String, required: true },
    htmlBody: { type: String, required: true },
    audienceType: {
      type: String,
      enum: ['kietians', 'students_kiet', 'both_kiet_lists', 'all_members', 'core_members', 'custom'],
      required: true,
    },
    toAddresses: [{ type: String, lowercase: true, trim: true }],
    senderEmail: { type: String, default: 'ieee_stb@kiet.edu' },
    deliveryMethod: {
      type: String,
      enum: ['smtp', 'gmail_draft', 'test_preview'],
      default: 'smtp',
    },
    status: {
      type: String,
      enum: ['sent', 'draft_opened', 'test_sent', 'failed'],
      default: 'sent',
    },
    errorMessage: { type: String, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    createdByName: { type: String, default: 'Super Admin' },
    createdByEmail: { type: String, default: '' },
  },
  { timestamps: true }
);

export const EmailCampaign = model<IEmailCampaign>('EmailCampaign', EmailCampaignSchema);

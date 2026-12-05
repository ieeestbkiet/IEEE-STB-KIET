import { Schema, model, Document, Types } from 'mongoose';

export type MessageAudience = 'all_members' | 'core_members' | 'selected_members';
export type MessagePriority = 'normal' | 'important' | 'urgent';

export interface IMessageReceipt {
  userId?: Types.ObjectId;
  email: string;
  name: string;
  at: Date;
}

export interface ITeamMessage extends Document {
  title: string;
  body: string;
  audience: MessageAudience;
  priority: MessagePriority;
  recipientMemberIds: Types.ObjectId[];
  recipientEmails: string[];
  recipientCount: number;
  emailSent?: boolean;
  emailDeliveryMethod?: 'none' | 'smtp' | 'gmail_draft';
  emailRecipientCount?: number;
  createdBy?: Types.ObjectId;
  createdByName: string;
  createdByEmail: string;
  readBy: IMessageReceipt[];
  acknowledgedBy: IMessageReceipt[];
  createdAt: Date;
  updatedAt: Date;
}

const receiptSchema = new Schema<IMessageReceipt>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const TeamMessageSchema = new Schema<ITeamMessage>(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    audience: {
      type: String,
      enum: ['all_members', 'core_members', 'selected_members'],
      default: 'all_members',
      index: true,
    },
    priority: {
      type: String,
      enum: ['normal', 'important', 'urgent'],
      default: 'normal',
    },
    recipientMemberIds: [{ type: Schema.Types.ObjectId, ref: 'Member' }],
    recipientEmails: [{ type: String, lowercase: true, trim: true }],
    recipientCount: { type: Number, default: 0 },
    emailSent: { type: Boolean, default: false },
    emailDeliveryMethod: { type: String, enum: ['none', 'smtp', 'gmail_draft'], default: 'none' },
    emailRecipientCount: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    createdByName: { type: String, default: 'Super Admin' },
    createdByEmail: { type: String, default: '' },
    readBy: { type: [receiptSchema], default: [] },
    acknowledgedBy: { type: [receiptSchema], default: [] },
  },
  { timestamps: true }
);

export const TeamMessage = model<ITeamMessage>('TeamMessage', TeamMessageSchema);

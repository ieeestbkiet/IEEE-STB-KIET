import { Schema, model, Document } from 'mongoose';

export interface IExpertTalk extends Document {
  title: string;
  guestName: string;
  guestDesignation: string;
  topic: string;
  videoUrl: string;
  thumbnailUrl: string;
  durationLabel: string;
  durationSeconds: number;
  orderIndex: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ExpertTalkSchema = new Schema<IExpertTalk>(
  {
    title: { type: String, required: true, trim: true },
    guestName: { type: String, required: true, trim: true },
    guestDesignation: { type: String, default: '', trim: true },
    topic: { type: String, default: '', trim: true },
    videoUrl: { type: String, required: true, trim: true },
    thumbnailUrl: { type: String, default: '', trim: true },
    durationLabel: { type: String, default: '', trim: true },
    durationSeconds: { type: Number, default: 0 },
    orderIndex: { type: Number, default: 0 },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ExpertTalk = model<IExpertTalk>('ExpertTalk', ExpertTalkSchema);

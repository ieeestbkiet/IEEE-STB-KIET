import { Schema, model, Document } from 'mongoose';

export interface IDignitary extends Document {
  name: string;
  designation: string;
  academicTitle?: string;
  institution?: string;
  email?: string;
  photoUrl: string;
  quote: string;
  orderIndex: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DignitarySchema = new Schema<IDignitary>(
  {
    name: { type: String, required: true, trim: true },
    designation: { type: String, required: true, trim: true },
    academicTitle: { type: String, default: '', trim: true },
    institution: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    photoUrl: { type: String, default: '' },
    quote: { type: String, default: '' },
    orderIndex: { type: Number, default: 0 },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Dignitary = model<IDignitary>('Dignitary', DignitarySchema);


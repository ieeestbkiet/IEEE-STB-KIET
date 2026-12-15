import { Schema, model, Document, Types } from 'mongoose';

export interface IPublication extends Document {
  title: string;
  edition?: string;
  description?: string;
  coverImageUrl?: string;
  pdfUrl: string;
  hasStoredPdf: boolean;
  pageCount?: number;
  orderIndex: number;
  isPublished: boolean;
  readCount: number;
  downloadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const PublicationSchema = new Schema<IPublication>(
  {
    title: { type: String, required: true, trim: true },
    edition: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    coverImageUrl: { type: String, default: '', trim: true },
    pdfUrl: { type: String, default: '', trim: true },
    hasStoredPdf: { type: Boolean, default: false },
    pageCount: { type: Number, default: 0 },
    orderIndex: { type: Number, default: 0, index: true },
    isPublished: { type: Boolean, default: true, index: true },
    readCount: { type: Number, default: 0 },
    downloadCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Publication = model<IPublication>('Publication', PublicationSchema);

export interface IPublicationFile extends Document {
  publicationId: Types.ObjectId;
  filename: string;
  contentType: string;
  sizeBytes: number;
  data: Buffer;
  createdAt: Date;
}

const PublicationFileSchema = new Schema<IPublicationFile>(
  {
    publicationId: { type: Schema.Types.ObjectId, ref: 'Publication', required: true, unique: true, index: true },
    filename: { type: String, default: 'magazine.pdf' },
    contentType: { type: String, default: 'application/pdf' },
    sizeBytes: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const PublicationFile = model<IPublicationFile>('PublicationFile', PublicationFileSchema);

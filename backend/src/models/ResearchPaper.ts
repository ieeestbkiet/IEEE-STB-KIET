import { Schema, model, Document } from 'mongoose';

export interface IResearchPaper extends Document {
  title: string;
  authors: string[];
  venue: string;
  year: number;
  abstract?: string;
  paperUrl?: string;
  doi?: string;
  publishedIn?: string;
  conferenceDate?: string;
  ieeeXploreDate?: string;
  publisher?: string;
  electronicIsbn?: string;
  podIsbn?: string;
  conferenceLocation?: string;
  submittedByEmail?: string;
  submittedByCollegeId?: string;
  department?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: Date;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ResearchPaperSchema = new Schema<IResearchPaper>(
  {
    title: { type: String, required: true, trim: true },
    authors: { type: [String], required: true },
    venue: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    abstract: { type: String, default: '' },
    paperUrl: { type: String, default: '' },
    doi: { type: String, default: '' },
    publishedIn: { type: String, default: '' },
    conferenceDate: { type: String, default: '' },
    ieeeXploreDate: { type: String, default: '' },
    publisher: { type: String, default: 'IEEE' },
    electronicIsbn: { type: String, default: '' },
    podIsbn: { type: String, default: '' },
    conferenceLocation: { type: String, default: '' },
    submittedByEmail: { type: String, default: '' },
    submittedByCollegeId: { type: String, default: '' },
    department: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
      index: true,
    },
    reviewedBy: { type: String, default: '' },
    reviewedAt: { type: Date },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const ResearchPaper = model<IResearchPaper>('ResearchPaper', ResearchPaperSchema);


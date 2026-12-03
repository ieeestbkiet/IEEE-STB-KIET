import { Schema, model, Document, Types } from 'mongoose';

export interface IFormSubmission extends Document {
  formId: Types.ObjectId;
  data: Record<string, any>;
  submitterEmail?: string;
  submittedByUserId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const FormSubmissionSchema = new Schema<IFormSubmission>(
  {
    formId: { type: Schema.Types.ObjectId, ref: 'CustomForm', required: true, index: true },
    data: { type: Schema.Types.Mixed, required: true, default: {} },
    submitterEmail: { type: String, default: '', lowercase: true, trim: true, index: true },
    submittedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const FormSubmission = model<IFormSubmission>('FormSubmission', FormSubmissionSchema);

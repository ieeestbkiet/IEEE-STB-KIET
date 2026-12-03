import { Schema, model, Document, Types } from 'mongoose';

export type CustomFieldType =
  | 'text'
  | 'email'
  | 'phone'
  | 'number'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'url';

export type FormCategory = 'event_registration' | 'recruitment' | 'workshop' | 'general';

export interface ICustomFormField {
  id: string;
  key: string;
  label: string;
  type: CustomFieldType;
  placeholder?: string;
  required: boolean;
  options?: string[];
}

export interface ICustomForm extends Document {
  title: string;
  slug: string;
  category: FormCategory;
  description: string;
  submitButtonLabel: string;
  successMessage: string;
  isActive: boolean;
  allowMultipleSubmissions: boolean;
  fields: ICustomFormField[];
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const FormFieldSchema = new Schema<ICustomFormField>(
  {
    id: { type: String, required: true },
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['text', 'email', 'phone', 'number', 'textarea', 'select', 'checkbox', 'url'],
      default: 'text',
    },
    placeholder: { type: String, default: '' },
    required: { type: Boolean, default: false },
    options: [{ type: String, trim: true }],
  },
  { _id: false }
);

const CustomFormSchema = new Schema<ICustomForm>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: {
      type: String,
      enum: ['event_registration', 'recruitment', 'workshop', 'general'],
      default: 'event_registration',
    },
    description: { type: String, default: '' },
    submitButtonLabel: { type: String, default: 'Submit Registration' },
    successMessage: {
      type: String,
      default: 'Thank you! Your registration has been recorded successfully.',
    },
    isActive: { type: Boolean, default: false, index: true },
    allowMultipleSubmissions: { type: Boolean, default: false },
    fields: { type: [FormFieldSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const CustomForm = model<ICustomForm>('CustomForm', CustomFormSchema);

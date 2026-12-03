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

export interface CustomFormField {
  id: string;
  key: string;
  label: string;
  type: CustomFieldType;
  placeholder?: string;
  required: boolean;
  options?: string[];
}

export interface CustomFormItem {
  _id: string;
  title: string;
  slug: string;
  category: FormCategory;
  description: string;
  submitButtonLabel: string;
  successMessage: string;
  isActive: boolean;
  allowMultipleSubmissions: boolean;
  fields: CustomFormField[];
  submissionCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface FormSubmissionItem {
  _id: string;
  formId: string;
  data: Record<string, any>;
  submitterEmail?: string;
  createdAt: string;
}

export const CATEGORY_LABELS: Record<FormCategory, string> = {
  event_registration: 'Event Registration',
  recruitment: 'Recruitment / Drive',
  workshop: 'Workshop / Seminar',
  general: 'General Form',
};

export const CATEGORY_BADGES: Record<FormCategory, string> = {
  event_registration: 'bg-blue-50 text-ieee-blue border-blue-200',
  recruitment: 'bg-purple-50 text-purple-700 border-purple-200',
  workshop: 'bg-amber-50 text-amber-800 border-amber-200',
  general: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const FIELD_TYPES: Array<{ value: CustomFieldType; label: string }> = [
  { value: 'text', label: 'Short Text' },
  { value: 'email', label: 'Email Address' },
  { value: 'phone', label: 'Phone Number' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Dropdown Select' },
  { value: 'textarea', label: 'Long Text / Paragraph' },
  { value: 'checkbox', label: 'Checkbox (Yes/No)' },
  { value: 'url', label: 'Website / Profile URL' },
];

export const makeFieldId = () => `fld-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const STARTER_TEMPLATES: Record<
  'event' | 'recruitment' | 'workshop' | 'blank',
  {
    title: string;
    category: FormCategory;
    description: string;
    submitButtonLabel: string;
    fields: CustomFormField[];
  }
> = {
  event: {
    title: 'IEEE Event Registration',
    category: 'event_registration',
    description: 'Register your seat for the upcoming IEEE STB KIET technical event.',
    submitButtonLabel: 'Confirm Registration',
    fields: [
      { id: 'tpl-e1', key: 'full_name', label: 'Full Name', type: 'text', placeholder: 'e.g. Aarav Sharma', required: true, options: [] },
      { id: 'tpl-e2', key: 'email', label: 'College Email', type: 'email', placeholder: 'name@kiet.edu', required: true, options: [] },
      { id: 'tpl-e3', key: 'phone', label: 'WhatsApp / Phone Number', type: 'phone', placeholder: '+91 9876543210', required: true, options: [] },
      { id: 'tpl-e4', key: 'branch', label: 'Branch / Department', type: 'select', placeholder: '', required: true, options: ['CSE', 'CSE AI', 'CSE AIML', 'IT', 'ECE', 'ELCE', 'EEE', 'ME'] },
      { id: 'tpl-e5', key: 'year', label: 'Year of Study', type: 'select', placeholder: '', required: true, options: ['1st Year', '2nd Year', '3rd Year', '4th Year'] },
      { id: 'tpl-e6', key: 'team_name', label: 'Team Name (if applicable)', type: 'text', placeholder: 'Solo or team name', required: false, options: [] },
    ],
  },
  recruitment: {
    title: 'IEEE STB KIET Team Intake',
    category: 'recruitment',
    description: 'Submit your details and preferred domain for the branch induction cycle.',
    submitButtonLabel: 'Submit Form',
    fields: [
      { id: 'tpl-r1', key: 'full_name', label: 'Full Name', type: 'text', placeholder: 'Your full name', required: true, options: [] },
      { id: 'tpl-r2', key: 'email', label: 'College Email', type: 'email', placeholder: 'student@kiet.edu', required: true, options: [] },
      { id: 'tpl-r3', key: 'phone', label: 'Phone Number', type: 'phone', placeholder: '+91 ...', required: true, options: [] },
      { id: 'tpl-r4', key: 'branch', label: 'Department', type: 'select', placeholder: '', required: true, options: ['CSE', 'CSE AI', 'CSE AIML', 'IT', 'ECE', 'ELCE', 'EEE', 'ME'] },
      { id: 'tpl-r5', key: 'year', label: 'Year', type: 'select', placeholder: '', required: true, options: ['1st Year', '2nd Year', '3rd Year'] },
      { id: 'tpl-r6', key: 'domain', label: 'Preferred Domain', type: 'select', placeholder: '', required: true, options: ['Technical & Web Dev', 'Robotics & IoT', 'Event Management', 'Marketing & PR', 'Graphics & Design', 'Content & Research'] },
      { id: 'tpl-r7', key: 'portfolio_url', label: 'GitHub / LinkedIn / Portfolio Link', type: 'url', placeholder: 'https://...', required: false, options: [] },
      { id: 'tpl-r8', key: 'motivation', label: 'Why do you want to join this domain?', type: 'textarea', placeholder: 'Share your skills or interest...', required: true, options: [] },
    ],
  },
  workshop: {
    title: 'Hands-On Technical Workshop Sign-Up',
    category: 'workshop',
    description: 'Reserve your slot for our upcoming hands-on lab session.',
    submitButtonLabel: 'Reserve Seat',
    fields: [
      { id: 'tpl-w1', key: 'full_name', label: 'Full Name', type: 'text', placeholder: 'Full name', required: true, options: [] },
      { id: 'tpl-w2', key: 'email', label: 'Email Address', type: 'email', placeholder: 'student@kiet.edu', required: true, options: [] },
      { id: 'tpl-w3', key: 'branch', label: 'Department', type: 'select', placeholder: '', required: true, options: ['CSE', 'IT', 'ECE', 'ELCE', 'EEE', 'ME'] },
      { id: 'tpl-w4', key: 'ieee_member', label: 'Existing IEEE Member?', type: 'checkbox', placeholder: '', required: false, options: [] },
    ],
  },
  blank: {
    title: 'Custom IEEE Registration Form',
    category: 'general',
    description: 'Fill out the form below to submit your registration.',
    submitButtonLabel: 'Submit',
    fields: [
      { id: 'tpl-b1', key: 'full_name', label: 'Full Name', type: 'text', placeholder: 'Full name', required: true, options: [] },
      { id: 'tpl-b2', key: 'email', label: 'Email Address', type: 'email', placeholder: 'student@kiet.edu', required: true, options: [] },
    ],
  },
};

export const formatFieldValue = (val: any): string => {
  if (val === undefined || val === null || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (Array.isArray(val)) return val.join(', ');
  return String(val);
};

const csvEscape = (val: string): string => {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
};

export const exportSubmissionsToCsv = (
  form: CustomFormItem,
  submissions: FormSubmissionItem[]
): void => {
  const headers = [...form.fields.map((f) => f.label), 'Submitted At'];
  const rows = submissions.map((sub) => {
    const vals = form.fields.map((f) => {
      const raw = sub.data?.[f.key];
      if (typeof raw === 'boolean') return raw ? 'Yes' : 'No';
      if (raw === undefined || raw === null) return '';
      return String(raw);
    });
    vals.push(new Date(sub.createdAt).toLocaleString());
    return vals.map(csvEscape).join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${form.slug || 'form'}-registrations.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

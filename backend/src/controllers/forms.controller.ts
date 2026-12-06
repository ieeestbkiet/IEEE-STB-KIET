import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { CustomForm, ICustomFormField } from '../models/CustomForm';
import { FormSubmission } from '../models/FormSubmission';
import { logAudit } from '../utils/auditLogger';

const toSlug = (input: string): string => {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `form-${Date.now().toString(36)}`;
};

const toFieldKey = (input: string, idx: number): string => {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || `field_${idx + 1}`;
};

const normalizeFields = (rawFields: any[]): ICustomFormField[] => {
  const usedKeys = new Set<string>();
  return rawFields
    .filter((f) => f && String(f.label || '').trim())
    .map((f, idx) => {
      let key = toFieldKey(String(f.key || f.label || ''), idx);
      while (usedKeys.has(key)) {
        key = `${key}_${idx + 1}`;
      }
      usedKeys.add(key);

      const allowedTypes = new Set([
        'text',
        'email',
        'phone',
        'number',
        'textarea',
        'select',
        'checkbox',
        'url',
      ]);
      const type = allowedTypes.has(f.type) ? f.type : 'text';

      const options = Array.isArray(f.options)
        ? f.options.map((o: any) => String(o).trim()).filter(Boolean)
        : typeof f.options === 'string'
        ? f.options
            .split(',')
            .map((o: string) => o.trim())
            .filter(Boolean)
        : [];

      return {
        id: String(f.id || `fld-${idx + 1}-${Date.now().toString(36)}`),
        key,
        label: String(f.label).trim(),
        type,
        placeholder: String(f.placeholder || '').trim(),
        required: Boolean(f.required),
        options,
      };
    });
};

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================

export const getActivePublicForms = async (_req: Request, res: Response) => {
  try {
    const activeForms = await CustomForm.find({ isActive: true })
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      isActive: activeForms.length > 0,
      data: activeForms,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getPublicFormByIdentifier = async (req: Request, res: Response) => {
  try {
    const { identifier } = req.params;
    const query: any = mongoose.Types.ObjectId.isValid(identifier)
      ? { $or: [{ _id: identifier }, { slug: identifier.toLowerCase() }], isActive: true }
      : { slug: identifier.toLowerCase(), isActive: true };

    const form = await CustomForm.findOne(query).lean();
    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'This form is currently inactive or unavailable.',
      });
    }

    return res.status(200).json({ success: true, data: form });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const submitPublicForm = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: 'Registration form not found.',
      });
    }
    const candidate = req.body?.data !== undefined ? req.body.data : req.body;
    const rawData =
      candidate && typeof candidate === 'object' && !Array.isArray(candidate) ? candidate : {};

    const form = await CustomForm.findById(id);
    if (!form || !form.isActive) {
      return res.status(400).json({
        success: false,
        message: 'This registration form is no longer accepting submissions.',
      });
    }

    const sanitizedData: Record<string, any> = {};
    let extractedEmail = '';

    for (const field of form.fields) {
      const rawVal = rawData[field.key];

      if (field.type === 'checkbox') {
        const checked = Boolean(rawVal === true || rawVal === 'true' || rawVal === 'on');
        if (field.required && !checked) {
          return res.status(400).json({
            success: false,
            message: `"${field.label}" must be checked.`,
          });
        }
        sanitizedData[field.key] = checked;
        continue;
      }

      const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal).trim();
      if (field.required && !strVal) {
        return res.status(400).json({
          success: false,
          message: `Please fill out "${field.label}".`,
        });
      }

      if (strVal && field.type === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
          return res.status(400).json({
            success: false,
            message: `Please enter a valid email address for "${field.label}".`,
          });
        }
        const emailLower = strVal.toLowerCase();
        if (!extractedEmail) extractedEmail = emailLower;
        sanitizedData[field.key] = emailLower;
        continue;
      }

      if (strVal && field.type === 'url' && !/^https?:\/\//i.test(strVal)) {
        return res.status(400).json({
          success: false,
          message: `"${field.label}" must be a valid URL starting with http:// or https://.`,
        });
      }

      if (strVal && field.type === 'select' && field.options && field.options.length > 0) {
        if (!field.options.includes(strVal)) {
          return res.status(400).json({
            success: false,
            message: `Invalid selection for "${field.label}".`,
          });
        }
      }

      if (strVal && field.type === 'number') {
        const num = Number(strVal);
        if (Number.isNaN(num)) {
          return res.status(400).json({
            success: false,
            message: `"${field.label}" must be a numeric value.`,
          });
        }
        sanitizedData[field.key] = num;
        continue;
      }

      sanitizedData[field.key] = strVal;
      if (!extractedEmail && strVal && field.key.includes('email')) {
        extractedEmail = strVal.toLowerCase();
      }
    }

    if (!form.allowMultipleSubmissions && extractedEmail) {
      const existing = await FormSubmission.findOne({
        formId: form._id,
        submitterEmail: extractedEmail,
      });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'A submission with this email has already been recorded for this form.',
        });
      }
    }

    const submission = await FormSubmission.create({
      formId: form._id,
      data: sanitizedData,
      submitterEmail: extractedEmail,
      submittedByUserId: req.user?._id,
    });

    return res.status(201).json({
      success: true,
      message: form.successMessage || 'Registration recorded successfully!',
      data: submission,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================================================
// ADMIN ENDPOINTS (Form Builder, Toggle Active, Filter Data, Delete Entry)
// ============================================================================

export const listAdminForms = async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const forms = await CustomForm.find().sort({ isActive: -1, updatedAt: -1 }).lean();
    const counts = await FormSubmission.aggregate([
      { $group: { _id: '$formId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map<string, number>();
    counts.forEach((c) => countMap.set(String(c._id), c.count));

    const enriched = forms.map((f) => ({
      ...f,
      submissionCount: countMap.get(String(f._id)) || 0,
    }));

    return res.status(200).json({ success: true, data: enriched });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createCustomForm = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      title,
      category,
      description,
      submitButtonLabel,
      successMessage,
      isActive,
      allowMultipleSubmissions,
      fields,
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Form title is required' });
    }

    const normalizedFields = Array.isArray(fields) ? normalizeFields(fields) : [];
    if (normalizedFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one form field is required.',
      });
    }

    let slug = toSlug(title);
    const existingSlug = await CustomForm.findOne({ slug });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

const ALLOWED_CATEGORIES = new Set(['event_registration', 'recruitment', 'workshop', 'general']);

    const form = await CustomForm.create({
      title: String(title).trim(),
      slug,
      category: ALLOWED_CATEGORIES.has(category) ? category : 'event_registration',
      description: String(description || '').trim(),
      submitButtonLabel: String(submitButtonLabel || 'Submit Registration').trim(),
      successMessage: String(
        successMessage || 'Thank you! Your registration has been recorded successfully.'
      ).trim(),
      isActive: Boolean(isActive),
      allowMultipleSubmissions: Boolean(allowMultipleSubmissions),
      fields: normalizedFields,
      createdBy: req.user?._id,
    });

    await logAudit(req, 'CREATE', 'recruitment', (form._id as any).toString(), {
      title: form.title,
      category: form.category,
      isActive: form.isActive,
      fieldCount: normalizedFields.length,
    });

    return res.status(201).json({
      success: true,
      message: 'Custom form created successfully',
      data: form,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCustomForm = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Form not found' });
    }
    const form = await CustomForm.findById(id);
    if (!form) {
      return res.status(404).json({ success: false, message: 'Form not found' });
    }

    const {
      title,
      category,
      description,
      submitButtonLabel,
      successMessage,
      isActive,
      allowMultipleSubmissions,
      fields,
    } = req.body;

    if (title !== undefined && String(title).trim()) form.title = String(title).trim();
    if (category !== undefined) {
      const allowedCategories = new Set(['event_registration', 'recruitment', 'workshop', 'general']);
      if (allowedCategories.has(category)) form.category = category;
    }
    if (description !== undefined) form.description = String(description).trim();
    if (submitButtonLabel !== undefined && String(submitButtonLabel).trim()) {
      form.submitButtonLabel = String(submitButtonLabel).trim();
    }
    if (successMessage !== undefined && String(successMessage).trim()) {
      form.successMessage = String(successMessage).trim();
    }
    if (isActive !== undefined) form.isActive = Boolean(isActive);
    if (allowMultipleSubmissions !== undefined) {
      form.allowMultipleSubmissions = Boolean(allowMultipleSubmissions);
    }
    if (Array.isArray(fields)) {
      const normalized = normalizeFields(fields);
      if (normalized.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Form must keep at least one field.',
        });
      }
      form.fields = normalized;
    }

    await form.save();
    await logAudit(req, 'UPDATE', 'recruitment', id, {
      title: form.title,
      isActive: form.isActive,
    });

    return res.status(200).json({
      success: true,
      message: 'Form updated successfully',
      data: form,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteCustomForm = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Form not found' });
    }
    const form = await CustomForm.findByIdAndDelete(id);
    if (!form) {
      return res.status(404).json({ success: false, message: 'Form not found' });
    }
    await FormSubmission.deleteMany({ formId: form._id });

    await logAudit(req, 'DELETE', 'recruitment', id, { title: form.title });
    return res.status(200).json({ success: true, message: 'Form and its submissions deleted' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getFormSubmissions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Form not found' });
    }
    const form = await CustomForm.findById(id).lean();
    if (!form) {
      return res.status(404).json({ success: false, message: 'Form not found' });
    }

    const submissions = await FormSubmission.find({ formId: id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { form, submissions },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteFormSubmission = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { submissionId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      return res.status(404).json({ success: false, message: 'Submission record not found' });
    }
    const removed = await FormSubmission.findByIdAndDelete(submissionId);
    if (!removed) {
      return res.status(404).json({ success: false, message: 'Submission record not found' });
    }
    return res.status(200).json({ success: true, message: 'Submission entry removed' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

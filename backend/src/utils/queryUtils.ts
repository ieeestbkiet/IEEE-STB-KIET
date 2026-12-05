import mongoose from 'mongoose';

/**
 * Escapes special RegExp metacharacters in user search input before passing to MongoDB $regex.
 */
export const escapeRegex = (value: unknown): string => {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Checks whether a route/query parameter is a valid MongoDB ObjectId string.
 */
export const isValidObjectId = (id: unknown): boolean => {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
};

/**
 * Parses and bounds a positive integer query parameter (e.g. limit or page).
 */
export const clampPositiveInt = (
  value: unknown,
  fallback: number,
  min = 1,
  max = 200
): number => {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(num)));
};

/**
 * Validates that a parsed Date input is a valid non-NaN Date object.
 */
export const parseValidDate = (value: unknown): Date | null => {
  if (!value) return null;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

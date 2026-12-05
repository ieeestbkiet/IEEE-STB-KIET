/**
 * Safely normalizes an API collection into an array to prevent `.map` / `.filter` TypeErrors.
 */
export const asArray = <T = any>(value: unknown): T[] => {
  return Array.isArray(value) ? (value as T[]) : [];
};

/**
 * Formats a date string safely, returning a fallback label if null or invalid.
 */
export const formatSafeDate = (
  value: unknown,
  fallback: string = 'TBA'
): string => {
  if (!value) return fallback;
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleDateString();
};

/**
 * Converts an ISO date or Date instance into local YYYY-MM-DDTHH:mm string
 * suitable for `<input type="datetime-local">` without UTC offset drift.
 */
export const toLocalDatetimeInput = (value?: string | Date | null): string => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

/**
 * Sanitizes external URLs to block unsafe schemes (`javascript:`, `data:`) while
 * normalizing domain-only strings to https://.
 */
export const safeExternalUrl = (raw?: string | null): string => {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '#';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '#';
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

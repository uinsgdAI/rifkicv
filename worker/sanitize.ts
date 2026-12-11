/**
 * Sanitize plain and simple markdown text so no unsafe HTML or javascript: links survive.
 * We also render markdown on the client as pure React elements (never dangerouslySetInnerHTML).
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/\0/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export function sanitizeMarkdownText(input: string): string {
  return input
    .replace(/\0/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/javascript:/gi, '')
    .trim();
}

export function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

export function normalizeName(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

export function normalizeSearchQuery(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, ' ');
  return trimmed
    .replace(/[^\p{L}\p{N}\s'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCertificateNumber(input: string): string {
  const compact = input.trim().toUpperCase().replace(/[\s-]/g, '');
  const match = compact.match(/^CERT(\d{6})([A-Z0-9]{8})$/);
  if (!match) {
    return compact;
  }
  return `CERT-${match[1]}-${match[2]}`;
}

export function parseEmailList(input: string): { valid: string[]; invalid: string[] } {
  const parts = input
    .split(/[,;\s]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const valid: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const part of parts) {
    const normalized = normalizeEmail(part);
    if (seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    if (EMAIL_PATTERN.test(normalized)) {
      valid.push(normalized);
    } else {
      invalid.push(part);
    }
  }

  return { valid, invalid };
}

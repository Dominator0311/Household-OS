export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    const number = cleaned.slice(2);
    return `+91 ${number.slice(0, 5)} ${number.slice(5)}`;
  }
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

export function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/\s/g, '');
  if (cleaned.startsWith('+91')) return cleaned;
  if (cleaned.startsWith('91') && cleaned.length === 12) return `+${cleaned}`;
  if (cleaned.length === 10) return `+91${cleaned}`;
  return cleaned;
}

/**
 * Returns true if a string looks like a phone number safe to pass to a
 * `tel:` URI handler. Allows:
 *   - optional leading `+`
 *   - 7-21 digits
 *   - whitespace and hyphens between digits
 *
 * Rejects everything else (including URI scheme injection like
 * `tel:1234;malicious-payload` or any non-digit/non-separator character).
 *
 * Used at the boundary in screens that build `tel:` links from DB-stored
 * phone strings — defense in depth in case a write path ever lets a
 * malformed value into the table. Closes Security HIGH-6.
 */
export function isValidTelLinkInput(phone: string | null | undefined): boolean {
  if (!phone) return false;
  return /^\+?[\d][\d\s\-]{6,20}$/.test(phone);
}

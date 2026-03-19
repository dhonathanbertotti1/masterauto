/**
 * Phone number utilities
 * Normalizes and validates phone numbers to WhatsApp format
 */

/**
 * Removes all non-digit characters from a phone number
 */
export function stripNonDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Normalizes a Brazilian phone number to E.164-like format (digits only, with country code)
 * Supports: +55 11 99999-9999, 011999999999, 11999999999, etc.
 */
export function normalizePhone(rawPhone: string): string {
  let digits = stripNonDigits(rawPhone);

  // If starts with 00, strip leading 00 (international prefix)
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // If starts with +, it was already stripped; handle country code
  // If no country code, add Brazil's +55
  if (digits.length === 10 || digits.length === 11) {
    // Local Brazilian number without country code
    digits = '55' + digits;
  } else if (digits.startsWith('0') && (digits.length === 11 || digits.length === 12)) {
    // Strip leading 0 (trunk prefix) and add country code
    digits = '55' + digits.slice(1);
  }

  return digits;
}

/**
 * Converts a normalized phone number to WhatsApp JID format
 * e.g.: 5511999999999 → 5511999999999@c.us
 */
export function toWhatsAppId(phone: string): string {
  const normalized = normalizePhone(phone);
  return `${normalized}@c.us`;
}

/**
 * Validates whether a phone string is a valid WhatsApp-sendable number.
 * Brazilian numbers: 12 digits (55 + 2-digit DDD + 9-digit mobile)
 *                 or 12 digits (55 + 2-digit DDD + 8-digit landline)
 */
export function isValidPhone(rawPhone: string): boolean {
  const normalized = normalizePhone(rawPhone);
  // Must be digits only, between 10 and 15 chars (E.164 max is 15)
  return /^\d{10,15}$/.test(normalized);
}

/**
 * Extracts the display phone number from a WhatsApp JID
 * e.g.: 5511999999999@c.us → 5511999999999
 */
export function fromWhatsAppId(jid: string): string {
  return jid.replace('@c.us', '').replace('@s.whatsapp.net', '');
}

/**
 * Strict Gmail validation shared by client & server.
 * Enforces valid @gmail.com syntax (rejects other domains, malformed local parts,
 * consecutive dots, leading/trailing dots, or whitespace).
 */
const GMAIL_LOCAL_REGEX = /^(?!\.)(?!.*\.\.)[a-zA-Z0-9.]{6,30}(?<!\.)$/;

export function normalizeGmail(email: string): string {
  return String(email || "").trim().toLowerCase();
}

export function isValidGmail(email: string): boolean {
  const normalized = normalizeGmail(email);
  const parts = normalized.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (domain !== "gmail.com") return false;
  return GMAIL_LOCAL_REGEX.test(local);
}

export function validateGmailMessage(email: string): string | null {
  const normalized = normalizeGmail(email);
  if (!normalized) return "Please enter your Gmail address.";
  const parts = normalized.split("@");
  if (parts.length !== 2) return "Please enter a valid @gmail.com email address.";
  const [local, domain] = parts;
  if (domain !== "gmail.com") {
    return "Only valid @gmail.com addresses are accepted for ordering and book delivery.";
  }
  if (!GMAIL_LOCAL_REGEX.test(local)) {
    return "Please enter a valid Gmail username (6–30 letters, numbers, or single dots).";
  }
  return null;
}

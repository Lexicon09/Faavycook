/**
 * Formats an integer kobo amount into Nigerian Naira display (e.g. 450000 -> "₦4,500").
 * Shows decimals only if kobo % 100 !== 0.
 */
export function formatNairaFromKobo(kobo: number): string {
  const naira = kobo / 100;
  const hasKobo = kobo % 100 !== 0;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: hasKobo ? 2 : 0,
    maximumFractionDigits: hasKobo ? 2 : 0,
  }).format(naira);
}

/**
 * Normalizes Nigerian phone formats (080..., +23480..., 23480...) to 234XXXXXXXXXX.
 * Returns null if the input does not match a valid 10-digit Nigerian subscriber number.
 */
export function normalizeNigerianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length === 13 && digits.startsWith("234")) {
    return digits;
  }
  if (digits.length === 10 && /^[789]/.test(digits)) {
    return `234${digits}`;
  }
  return null;
}

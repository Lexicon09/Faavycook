/**
 * Calculates the grossed-up Paystack Nigeria local transaction fee in kobo
 * so Favycook's receives 100% of `baseKobo` (subtotal + delivery_fee).
 *
 * Paystack fee: 1.5% + ₦100 (10,000 kobo), with ₦100 waived if total < ₦2,500
 * (250,000 kobo), and fee capped at ₦2,000 (200,000 kobo).
 */
export function calculatePaystackFeeKobo(baseKobo: number): number {
  if (baseKobo <= 0) return 0;

  const WAIVER_THRESHOLD = 250_000; // ₦2,500 in kobo
  const FLAT_FEE = 10_000; // ₦100 in kobo
  const FEE_CAP = 200_000; // ₦2,000 in kobo
  const RATE = 0.015;

  const lowTotal = Math.ceil(baseKobo / (1 - RATE));
  if (lowTotal < WAIVER_THRESHOLD) {
    return lowTotal - baseKobo;
  }

  const standardTotal = Math.ceil((baseKobo + FLAT_FEE) / (1 - RATE));
  const standardFee = standardTotal - baseKobo;

  return Math.min(standardFee, FEE_CAP);
}

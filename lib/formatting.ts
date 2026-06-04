import { CURRENCY_CONVERSION_RATE, EXCHANGE_RATES_TO_USD } from './config';

/**
 * Converts a value in its database unit (paise/cents) to the target display currency in standard units.
 */
export function convertAmount(
  amountInSmallestUnit: number | bigint,
  fromCurrency: string,
  targetCurrency: 'INR' | 'USD'
): number {
  const amount = Number(amountInSmallestUnit) / 100; // Convert from smallest unit (paise/cents) to main unit

  if (fromCurrency === targetCurrency) {
    return amount;
  }

  // Step 1: Convert from source currency to USD
  let amountInUSD = amount;
  if (fromCurrency !== 'USD') {
    if (fromCurrency === 'INR') {
      amountInUSD = amount / CURRENCY_CONVERSION_RATE;
    } else {
      const rateToUSD = EXCHANGE_RATES_TO_USD[fromCurrency] || 1.0;
      amountInUSD = amount * rateToUSD;
    }
  }

  // Step 2: Convert from USD to target currency (INR or USD)
  if (targetCurrency === 'INR') {
    return amountInUSD * CURRENCY_CONVERSION_RATE;
  } else {
    return amountInUSD;
  }
}

/**
 * Formats standard amount into a localized currency string.
 * Uses en-IN for INR (Lakh/Crore system: ₹42,00,000) and en-US for USD ($50,400).
 */
export function formatCurrencyString(amount: number, targetCurrency: 'INR' | 'USD'): string {
  if (targetCurrency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  } else {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(amount);
  }
}

/**
 * High-level helper to convert and format a database salary value.
 */
export function formatSalary(
  amountInSmallestUnit: number | bigint,
  fromCurrency: string,
  targetCurrency: 'INR' | 'USD'
): string {
  const converted = convertAmount(amountInSmallestUnit, fromCurrency, targetCurrency);
  return formatCurrencyString(converted, targetCurrency);
}

/**
 * Helper to serialize BigInt and Decimal fields in a Salary object to numbers/strings
 * so they can be safely passed to Client Components.
 */
export function serializeSalary(s: any): any {
  if (!s) return s;
  return {
    ...s,
    base_salary: Number(s.base_salary),
    bonus: Number(s.bonus),
    stock: Number(s.stock),
    total_compensation: Number(s.total_compensation),
    confidence_score: Number(s.confidence_score),
    submitted_at: s.submitted_at instanceof Date ? s.submitted_at.toISOString() : s.submitted_at
  };
}

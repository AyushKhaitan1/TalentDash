// Exchange rate mapping: 1 USD = 83.333333 INR
// Calculated exactly from: 4,200,000 INR / 50,400 USD = 83.333333
export const CURRENCY_CONVERSION_RATE = 83.333333;

// Other currencies fallback rates relative to USD if needed (standard for GBP/EUR)
export const EXCHANGE_RATES_TO_USD: Record<string, number> = {
  USD: 1.0,
  INR: 1 / CURRENCY_CONVERSION_RATE,
  GBP: 1.25, // 1 GBP = 1.25 USD
  EUR: 1.08, // 1 EUR = 1.08 USD
};

/**
 * Rounds a number to exactly one decimal place.
 * @param {number} value
 * @returns {number}
 */
const round1 = (value) => Math.round(value * 10) / 10;

/**
 * Converts Celsius to Fahrenheit and rounds to 1 decimal.
 * @param {number} c
 * @returns {number}
 */
export const celsiusToFahrenheit = (c) => round1((c * 9 / 5) + 32);

/**
 * Converts km/h to m/s and rounds to 1 decimal.
 * @param {number} kmh
 * @returns {number}
 */
export const kmhToMs = (kmh) => round1(kmh / 3.6);

/**
 * Helper to round raw climate service values to 1 decimal.
 * @param {number} value
 * @returns {number}
 */
export const roundTo1Decimal = (value) => round1(value);

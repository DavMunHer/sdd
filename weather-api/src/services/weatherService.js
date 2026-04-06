import { fetchWeatherData } from '../clients/openMeteoClient.js';
import { celsiusToFahrenheit, kmhToMs, roundTo1Decimal } from '../converters/unitConverter.js';

/**
 * Orchestrates fetch and unit conversions.
 * Returns the flat JSON object defined by the API contract.
 */
export async function getWeather() {
  const { temperature, windspeed, time } = await fetchWeatherData();

  return {
    temperature_celsius: roundTo1Decimal(temperature),
    temperature_fahrenheit: celsiusToFahrenheit(temperature),
    windspeed_kmh: roundTo1Decimal(windspeed),
    windspeed_ms: kmhToMs(windspeed),
    timestamp: time,
  };
}

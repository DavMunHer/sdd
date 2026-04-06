/**
 * Hardcoded URL for Open-Meteo Valencia forecast.
 */
const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast?latitude=39.47&longitude=-0.38&current_weather=true';

/**
 * Fetches current weather from Open-Meteo with timeout and validation.
 * @returns {Promise<Object>} The validated current_weather object.
 * @throws {Error} If retrieval fails (timeout, non-2xx, malformed data).
 */
export async function fetchWeatherData() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000);

  try {
    const response = await fetch(OPEN_METEO_URL, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Upstream returned status ${response.status}`);
    }

    let data;
    try {
      data = await response.json();
    } catch (err) {
      throw new Error('Malformed JSON response from upstream provider');
    }

    if (
      !data.current_weather ||
      typeof data.current_weather.temperature !== 'number' ||
      typeof data.current_weather.windspeed !== 'number' ||
      !data.current_weather.time
    ) {
      throw new Error('Incomplete data schema from upstream provider');
    }

    return data.current_weather;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Upstream provider timed out (exceeded 3000ms)');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

import { jest } from '@jest/globals';
import request from 'supertest';

// We must mock the module before importing the app that depends on it.
// In ESM, this requires using unstable_mockModule and dynamic imports.
jest.unstable_mockModule('../../src/clients/openMeteoClient.js', () => ({
  fetchWeatherData: jest.fn(),
}));

const openMeteoClient = await import('../../src/clients/openMeteoClient.js');
const { default: app } = await import('../../src/app.js');

describe('Integration Tests', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('GET /api/v1/weather', () => {
    test('Happy Path: Success 200 with correct schema and math', async () => {
      const mockData = {
        temperature: 19.5,
        windspeed: 10.2,
        time: '2026-04-06T11:45',
      };
      openMeteoClient.fetchWeatherData.mockResolvedValue(mockData);

      const response = await request(app).get('/api/v1/weather');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        temperature_celsius: 19.5,
        temperature_fahrenheit: 67.1,
        windspeed_kmh: 10.2,
        windspeed_ms: 2.8,
        timestamp: '2026-04-06T11:45',
      });
      expect(openMeteoClient.fetchWeatherData).toHaveBeenCalledTimes(1);
    });

    test('Upstream Timeout: Fail 502 with structured error', async () => {
      openMeteoClient.fetchWeatherData.mockRejectedValue(new Error('Upstream provider timed out (exceeded 3000ms)'));

      const response = await request(app).get('/api/v1/weather');

      expect(response.status).toBe(502);
      expect(response.body).toEqual({
        error: true,
        status: 502,
        message: 'Weather data temporarily unavailable from upstream provider.',
      });
    });

    test('Upstream 500: Fail 502 with structured error', async () => {
      openMeteoClient.fetchWeatherData.mockRejectedValue(new Error('Upstream returned status 500'));

      const response = await request(app).get('/api/v1/weather');

      expect(response.status).toBe(502);
      expect(response.body.error).toBe(true);
    });

    test('Malformed JSON: Fail 502', async () => {
      openMeteoClient.fetchWeatherData.mockRejectedValue(new Error('Malformed JSON response from upstream provider'));

      const response = await request(app).get('/api/v1/weather');

      expect(response.status).toBe(502);
    });

    test('Missing current_weather/fields: Fail 502', async () => {
      openMeteoClient.fetchWeatherData.mockRejectedValue(new Error('Incomplete data schema from upstream provider'));

      const response = await request(app).get('/api/v1/weather');

      expect(response.status).toBe(502);
    });
  });

  describe('GET /health', () => {
    test('Health check returns OK status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok' });
    });
  });

  describe('Unknown route', () => {
    test('Request to /nonexistent returns 404 with error body', async () => {
      const response = await request(app).get('/api/v1/nonexistent');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        error: true,
        status: 404,
        message: 'Not found.',
      });
    });
  });
});

import express from 'express';
import { getWeather } from '../services/weatherService.js';

const router = express.Router();

/**
 * GET /weather
 * 200 OK — success, returns a flat weather JSON object.
 * 502 Bad Gateway — Upstream provider failure (timeout, schema error, etc.).
 */
router.get('/weather', async (req, res) => {
  try {
    const weather = await getWeather();
    res.status(200).json(weather);
  } catch (error) {
    if (process.env.NODE_ENV !== 'test') {
      console.error(`Weather retrieval error: ${error.message}`);
    }
    res.status(502).json({
      error: true,
      status: 502,
      message: 'Weather data temporarily unavailable from upstream provider.',
    });
  }
});

export default router;

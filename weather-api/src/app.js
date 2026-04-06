import express from 'express';
import weatherRouter from './routes/weather.js';

const app = express();

/**
 * Health check endpoint for liveness/readiness probes.
 */
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

/**
 * Register weather router at versioned prefix.
 */
app.use('/api/v1', weatherRouter);

/**
 * Catch-all 404 handler for any path not matched above.
 */
app.use((req, res) => {
  res.status(404).json({
    error: true,
    status: 404,
    message: 'Not found.',
  });
});

export default app;

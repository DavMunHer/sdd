import app from './app.js';

const PORT = parseInt(process.env.PORT, 10) || 3000;

app.listen(PORT, () => {
  console.log(`Weather API server listening on http://localhost:${PORT}`);
});

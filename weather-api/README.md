# Weather Data REST API Service

A lightweight Express.js microservice that proxies current weather data for Valencia, Spain from the Open-Meteo API, providing dual-unit conversions (Celsius/Fahrenheit, km/h / m/s).

## Features
- Single endpoint `GET /api/v1/weather` with flat JSON response.
- Automated 3-second timeout for upstream requests.
- Comprehensive error handling returning 502 Bad Gateway on upstream failure.
- Full unit and integration test coverage.
- Containerized with a multi-stage, non-root Dockerfile.

## Quick Start (Local)

### Prerequisites
- Node.js 18+ (verified with 18.17+)
- npm 9+

### Installation
```bash
npm install
```

### Running the API
```bash
npm start
```
The server will be available at `http://localhost:3000`.

### Running Tests
```bash
npm test
```

## Running with Docker

### Build Image
```bash
docker build -t weather-api .
```

### Run Container
```bash
docker run -p 3000:3000 weather-api
```

## API Documentation

### GET /api/v1/weather
Returns the latest weather data for Valencia, Spain.

**Success Response (200 OK):**
```json
{
  "temperature_celsius": 19.5,
  "temperature_fahrenheit": 67.1,
  "windspeed_kmh": 10.2,
  "windspeed_ms": 2.8,
  "timestamp": "2026-04-06T11:45"
}
```

**Error Response (502 Bad Gateway):**
```json
{
  "error": true,
  "status": 502,
  "message": "Weather data temporarily unavailable from upstream provider."
}
```

### GET /health
Liveness/readiness probe.

**Response (200 OK):**
```json
{
  "status": "ok"
}
```

## Technology Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Testing:** Jest, Supertest
- **Containerization:** Docker (Alpine base)

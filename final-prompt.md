---
name: Weather API Implementation
overview: "Implement the Weather Data REST API Service per spec.md: an Express.js microservice that proxies Open-Meteo data with dual-unit conversions, comprehensive error handling, full test coverage, and a Dockerfile for container deployment."
todos:
  - id: scaffolding
    content: Initialize Node.js project, install express/jest/supertest, create directory structure
    status: pending
  - id: converters
    content: Implement celsiusToFahrenheit and kmhToMs pure functions in src/converters/unitConverter.js
    status: pending
  - id: converter-tests
    content: Write parameterized unit tests for both converters using spec reference tables
    status: pending
  - id: upstream-client
    content: Implement fetchWeatherData() with 3s timeout, status/schema validation in src/clients/openMeteoClient.js
    status: pending
  - id: service-layer
    content: Implement getWeather() orchestration in src/services/weatherService.js
    status: pending
  - id: express-app
    content: Create app.js (Express app + routes), routes/weather.js (weather router), server.js (entry point)
    status: pending
  - id: integration-tests
    content: Write 7 integration tests with supertest and mocked upstream client
    status: pending
  - id: containerization
    content: Write Dockerfile (multi-stage, non-root) and .dockerignore
    status: pending
  - id: readme
    content: Write README.md with quick-start, Docker, and endpoint docs
    status: pending
isProject: false
---

# Weather Data REST API -- Implementation Plan

## Architecture

```mermaid
graph TD
  subgraph container ["weather-api container"]
    ServerJS["server.js<br/>entry point, .listen on PORT"]
    AppJS["app.js<br/>Express app, route registration"]
    WeatherRoute["routes/weather.js<br/>GET /api/v1/weather"]
    HealthRoute["app.js inline<br/>GET /health"]
    CatchAll["app.js inline<br/>404 catch-all"]
    WeatherService["services/weatherService.js<br/>getWeather()"]
    OpenMeteoClient["clients/openMeteoClient.js<br/>fetchWeatherData()"]
    UnitConverter["converters/unitConverter.js<br/>celsiusToFahrenheit, kmhToMs"]
  end

  Client -->|"GET /api/v1/weather"| AppJS
  ServerJS --> AppJS
  AppJS --> WeatherRoute
  AppJS --> HealthRoute
  AppJS --> CatchAll
  WeatherRoute --> WeatherService
  WeatherService --> OpenMeteoClient
  WeatherService --> UnitConverter
  OpenMeteoClient -->|"HTTPS GET, 3s timeout"| OpenMeteo["Open-Meteo API"]
```

## Data flow

1. Client hits `GET /api/v1/weather`
2. Route handler calls `weatherService.getWeather()`
3. Service calls `openMeteoClient.fetchWeatherData()` which issues an HTTPS GET with a 3-second `AbortController` timeout
4. Client validates upstream response (2xx status, parseable JSON, `current_weather` with `temperature`, `windspeed`, `time` present)
5. Service extracts raw values, passes them through `celsiusToFahrenheit()` and `kmhToMs()`
6. Route handler returns flat JSON with all five fields, or catches any thrown error and returns the 502 error body

## Step 1 -- Project scaffolding

Create the project inside `weather-api/` within the workspace root.

- `npm init -y` to generate `package.json`, then edit it to add:
  - `"start": "node src/server.js"`
  - `"test": "jest --verbose"`
  - Jest config pointing at `tests/`
- `npm install express`
- `npm install --save-dev jest supertest`
- Create the directory skeleton: `src/routes/`, `src/services/`, `src/clients/`, `src/converters/`, `tests/unit/`, `tests/integration/`

## Step 2 -- Conversion logic (pure functions, no deps)

File: `src/converters/unitConverter.js`

Two exported functions, both using `Math.round(value * 10) / 10` for 1-decimal rounding:
- `celsiusToFahrenheit(c)` -- formula: `(c * 9/5) + 32`
- `kmhToMs(kmh)` -- formula: `kmh / 3.6`

## Step 3 -- Unit tests for conversions

File: `tests/unit/unitConverter.test.js`

Parameterized tests (`test.each`) using the exact reference tables from spec.md Section 4:
- `celsiusToFahrenheit`: 6 cases (0, 100, -40, 19.5, -273.15, 37)
- `kmhToMs`: 7 cases (0, 3.6, 36, 10.2, 1, 100, 360)
- Edge-case tests: confirm output is always `typeof number`, never `NaN`, never `Infinity`

Run `npm test` to verify green before proceeding.

## Step 4 -- Upstream client

File: `src/clients/openMeteoClient.js`

- Exports `fetchWeatherData()` (async)
- Uses Node.js built-in `fetch` with `AbortController` + `setTimeout(3000)` for the timeout
- Hardcoded URL constant: `https://api.open-meteo.com/v1/forecast?latitude=39.47&longitude=-0.38&current_weather=true`
- Validates:
  - Response status is 2xx (otherwise throw)
  - Body parses as JSON (otherwise throw)
  - `response.current_weather` exists and contains `temperature`, `windspeed`, `time` (otherwise throw)
- Returns the validated `current_weather` object
- Clears the abort timeout in a `finally` block to prevent leaks

## Step 5 -- Service orchestration

File: `src/services/weatherService.js`

- Imports `fetchWeatherData` and both converter functions
- Exports `getWeather()` (async)
- Calls `fetchWeatherData()`, destructures `{ temperature, windspeed, time }`
- Returns the flat response object:

```javascript
{
  temperature_celsius: round1(temperature),
  temperature_fahrenheit: celsiusToFahrenheit(temperature),
  windspeed_kmh: round1(windspeed),
  windspeed_ms: kmhToMs(windspeed),
  timestamp: time,
}
```

## Step 6 -- Express app and routes

File: `src/app.js` -- creates and exports the Express app (no `.listen()`, so `supertest` can use it directly):
- `GET /health` returns `200 { "status": "ok" }`
- Mounts weather router at `/api/v1`
- Catch-all middleware returns `404 { "error": true, "status": 404, "message": "Not found." }`

File: `src/routes/weather.js` -- Express Router:
- `GET /weather` handler: calls `getWeather()`, sends 200 JSON on success; catches any error and sends `502 { "error": true, "status": 502, "message": "Weather data temporarily unavailable from upstream provider." }`

File: `src/server.js` -- entry point:
- Imports `app`, reads `PORT` from `process.env` (default 3000), calls `app.listen()`

## Step 7 -- Integration tests

File: `tests/integration/weather.test.js`

Uses `supertest(app)` with `jest.mock('../src/clients/openMeteoClient')` to isolate from the network.

7 test cases mapping directly to the BDD acceptance criteria in spec.md Section 5:
- Happy path: mock returns valid upstream data, assert 200 + correct schema + conversion math
- Upstream timeout: mock rejects with abort error, assert 502 + error body
- Upstream 500: mock throws, assert 502
- Malformed JSON: mock throws parse error, assert 502
- Missing `current_weather`: mock returns incomplete object, assert 502
- Health check: `GET /health` returns 200 `{ "status": "ok" }`
- Unknown route: `GET /api/v1/nonexistent` returns 404 + error body

Run `npm test` to verify all green.

## Step 8 -- Containerization

File: `Dockerfile`
- Multi-stage build: `node:lts-alpine` base
- Stage 1 (build): copy `package*.json`, `npm ci --omit=dev`
- Stage 2 (runtime): copy from build stage, copy `src/`, non-root user, `EXPOSE 3000`, `CMD ["node", "src/server.js"]`

File: `.dockerignore`
- Excludes: `node_modules`, `tests/`, `*.md`, `.git`

## Step 9 -- README

File: `README.md`
- Quick-start instructions (`npm install`, `npm start`, `npm test`)
- Docker build/run commands
- Endpoint documentation summary

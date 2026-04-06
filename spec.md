# spec.md — Weather Data REST API Service

## 1. Executive Summary & System Context

### 1.1 Overview

A single-endpoint REST API microservice that provides current weather data for Valencia, Spain (39.47°N, 0.38°W). The service acts as a **transformation proxy**: it fetches raw weather data from the Open-Meteo public API, converts temperature and wind speed into dual unit systems, and returns a flat JSON payload to the caller.

### 1.2 Integration Points

```
┌──────────┐       GET /api/v1/weather       ┌──────────────────┐       HTTPS GET       ┌─────────────────┐
│  Client  │ ──────────────────────────────►  │  Weather Service  │ ────────────────────► │  Open-Meteo API  │
│          │ ◄──────────────────────────────  │  (Express.js)     │ ◄──────────────────── │  (Upstream)      │
└──────────┘       200 / 502 JSON            └──────────────────┘       200 JSON         └─────────────────┘
```

- **Upstream Dependency (outbound):**
  - Provider: Open-Meteo Forecast API
  - URL (hardcoded): `https://api.open-meteo.com/v1/forecast?latitude=39.47&longitude=-0.38&current_weather=true`
  - Protocol: HTTPS GET, unauthenticated
  - Response format: JSON
  - SLA: None (free tier, best-effort availability)
  - Data refresh interval: 900 seconds (15 minutes)

- **Downstream Consumers (inbound):**
  - Any HTTP client. No authentication or authorization required.

### 1.3 Scope Boundaries

This service explicitly does **NOT**:
- Store or persist historical weather data.
- Accept configurable latitude/longitude from the client.
- Implement authentication, authorization, or API key management.
- Implement rate limiting on its own endpoint.
- Cache upstream responses.

---

## 2. Architectural Decision Records (ADRs)

### ADR-001: Runtime & Framework

| Field | Value |
|---|---|
| **Status** | Accepted |
| **Context** | A lightweight REST framework is needed for a single-endpoint service handling ~28 req/sec sustained, deployed as a container. |
| **Decision** | Node.js with Express.js. |
| **Rationale** | Express is the team's known stack, minimizes operational risk. The async I/O model handles concurrent upstream HTTP calls efficiently at this load level. The ecosystem provides mature HTTP client libraries and testing tools. |
| **Consequences** | Ties the service to the Node.js runtime. Acceptable given the service's narrow scope and the team's expertise. |

### ADR-002: No Caching

| Field | Value |
|---|---|
| **Status** | Accepted |
| **Context** | The upstream data refreshes every 15 minutes. Caching would reduce latency and upstream load, and improve resilience. However, the stakeholder has explicitly opted for no caching after being informed of the trade-offs. |
| **Decision** | No response caching. Every inbound request triggers a fresh upstream call. |
| **Rationale** | Stakeholder decision. Simplifies the implementation by eliminating cache invalidation logic and TTL management. |
| **Consequences** | (1) Service availability is directly coupled to Open-Meteo uptime — the 99.99% target is aspirational, not guaranteed, since the upstream provider publishes no SLA. This is a **known, accepted risk**. (2) Upstream receives ~28 req/sec, which may trigger rate limiting. (3) Latency target relaxed to < 500ms P95 to accommodate upstream round-trip time. |

### ADR-003: Fail-Fast Error Handling

| Field | Value |
|---|---|
| **Status** | Accepted |
| **Context** | When the upstream provider is unreachable, times out, or returns a non-200/malformed response, the service needs a defined failure mode. |
| **Decision** | Fail-fast with HTTP 502 Bad Gateway and a structured JSON error body. No retries, no fallback data. |
| **Rationale** | Matches the no-caching decision. Provides honest, immediate feedback to consumers rather than serving stale or fabricated data. |
| **Consequences** | Consumers must implement their own retry/fallback logic. Any upstream degradation is directly visible to end users. |

### ADR-004: Flat Response Payload

| Field | Value |
|---|---|
| **Status** | Accepted |
| **Context** | Temperature and wind speed must be returned in two unit systems each. Three structural options were evaluated: flat object, nested by unit system, or query-parameter-driven unit selection. |
| **Decision** | Single flat JSON object with all unit variants present in every response. |
| **Rationale** | Simplest contract for consumers. No query parameter parsing needed. Single response schema to document and test. |
| **Consequences** | Consumers always receive all units regardless of need. Payload is marginally larger but negligible at this data volume. |

### ADR-005: Testing Strategy

| Field | Value |
|---|---|
| **Status** | Accepted |
| **Context** | Comprehensive unit testing is mandated for all conversion logic and core service behavior. |
| **Decision** | Jest as the testing framework. Unit tests cover all pure conversion functions with boundary/edge cases. Integration tests cover the HTTP layer using `supertest` with a mocked upstream client. |
| **Rationale** | Jest is the de facto standard for Node.js/Express testing. `supertest` enables in-process HTTP testing without spinning up a real server. Mocking the upstream client isolates tests from network dependencies. |
| **Consequences** | Test suite runs fast and deterministically. No external dependencies required for CI. |

---

## 3. API Contract

### 3.1 Endpoints

#### `GET /api/v1/weather`

Returns current weather data for Valencia, Spain with temperature in Celsius and Fahrenheit, and wind speed in km/h and m/s.

**Success Response — 200 OK**

```json
{
  "temperature_celsius": 19.5,
  "temperature_fahrenheit": 67.1,
  "windspeed_kmh": 10.2,
  "windspeed_ms": 2.8,
  "timestamp": "2026-04-06T11:45"
}
```

| Field | Type | Description |
|---|---|---|
| `temperature_celsius` | `number` | Temperature in degrees Celsius. Rounded to 1 decimal place. |
| `temperature_fahrenheit` | `number` | Temperature in degrees Fahrenheit. Rounded to 1 decimal place. |
| `windspeed_kmh` | `number` | Wind speed in kilometers per hour. Rounded to 1 decimal place. |
| `windspeed_ms` | `number` | Wind speed in meters per second. Rounded to 1 decimal place. |
| `timestamp` | `string` | ISO 8601 timestamp of the weather observation from the upstream source. |

**Error Response — 502 Bad Gateway**

Returned when the upstream Open-Meteo API is unreachable, times out (> 3s), returns a non-2xx status, or returns a malformed/unparseable response.

```json
{
  "error": true,
  "status": 502,
  "message": "Weather data temporarily unavailable from upstream provider."
}
```

#### `GET /health`

Liveness/readiness probe for container orchestration.

**Response — 200 OK**

```json
{
  "status": "ok"
}
```

#### All other routes — 404 Not Found

```json
{
  "error": true,
  "status": 404,
  "message": "Not found."
}
```

---

## 4. Unit Conversion Specifications

All conversions are pure functions with no side effects. All outputs are rounded to 1 decimal place.

### 4.1 Celsius to Fahrenheit

```
F = (C × 9/5) + 32
```

Reference values for test validation:

| Input (°C) | Expected Output (°F) |
|---|---|
| 0.0 | 32.0 |
| 100.0 | 212.0 |
| -40.0 | -40.0 |
| 19.5 | 67.1 |
| -273.15 | -459.7 |
| 37.0 | 98.6 |

### 4.2 km/h to m/s

```
m/s = km/h ÷ 3.6
```

Reference values for test validation:

| Input (km/h) | Expected Output (m/s) |
|---|---|
| 0.0 | 0.0 |
| 3.6 | 1.0 |
| 36.0 | 10.0 |
| 10.2 | 2.8 |
| 1.0 | 0.3 |
| 100.0 | 27.8 |
| 360.0 | 100.0 |

---

## 5. Acceptance Criteria (BDD Format)

### 5.1 Happy Path — Successful Weather Retrieval

```gherkin
Scenario: Successful weather data retrieval
  Given the Open-Meteo API is reachable and returns a valid response
  When a client sends GET /api/v1/weather
  Then the service responds with HTTP 200
  And the response Content-Type is application/json
  And the response body contains "temperature_celsius" as a number
  And the response body contains "temperature_fahrenheit" as a number
  And the response body contains "windspeed_kmh" as a number
  And the response body contains "windspeed_ms" as a number
  And the response body contains "timestamp" as a string
  And "temperature_fahrenheit" equals (temperature_celsius × 9/5) + 32 rounded to 1 decimal
  And "windspeed_ms" equals windspeed_kmh ÷ 3.6 rounded to 1 decimal
```

### 5.2 Conversion Accuracy — Temperature

```gherkin
Scenario: Celsius to Fahrenheit conversion at freezing point
  Given a temperature value of 0.0 degrees Celsius
  When the conversion function is invoked
  Then the result is 32.0 degrees Fahrenheit

Scenario: Celsius to Fahrenheit conversion at boiling point
  Given a temperature value of 100.0 degrees Celsius
  When the conversion function is invoked
  Then the result is 212.0 degrees Fahrenheit

Scenario: Celsius to Fahrenheit conversion at crossover point
  Given a temperature value of -40.0 degrees Celsius
  When the conversion function is invoked
  Then the result is -40.0 degrees Fahrenheit

Scenario: Celsius to Fahrenheit conversion at absolute zero
  Given a temperature value of -273.15 degrees Celsius
  When the conversion function is invoked
  Then the result is -459.7 degrees Fahrenheit
```

### 5.3 Conversion Accuracy — Wind Speed

```gherkin
Scenario: km/h to m/s conversion at zero
  Given a wind speed value of 0.0 km/h
  When the conversion function is invoked
  Then the result is 0.0 m/s

Scenario: km/h to m/s conversion at exact factor
  Given a wind speed value of 3.6 km/h
  When the conversion function is invoked
  Then the result is 1.0 m/s

Scenario: km/h to m/s conversion with rounding
  Given a wind speed value of 10.2 km/h
  When the conversion function is invoked
  Then the result is 2.8 m/s
```

### 5.4 Error Handling — Upstream Timeout

```gherkin
Scenario: Upstream API times out
  Given the Open-Meteo API does not respond within 3000 milliseconds
  When a client sends GET /api/v1/weather
  Then the service responds with HTTP 502
  And the response body contains "error" as true
  And the response body "message" is "Weather data temporarily unavailable from upstream provider."
```

### 5.5 Error Handling — Upstream Non-2xx

```gherkin
Scenario: Upstream API returns server error
  Given the Open-Meteo API responds with HTTP 500
  When a client sends GET /api/v1/weather
  Then the service responds with HTTP 502
  And the response body contains "error" as true
  And the response body "message" is "Weather data temporarily unavailable from upstream provider."
```

### 5.6 Error Handling — Upstream Malformed Response

```gherkin
Scenario: Upstream API returns unparseable body
  Given the Open-Meteo API responds with HTTP 200 but the body is not valid JSON
  When a client sends GET /api/v1/weather
  Then the service responds with HTTP 502
  And the response body contains "error" as true

Scenario: Upstream API returns JSON missing required fields
  Given the Open-Meteo API responds with HTTP 200 but "current_weather" is absent
  When a client sends GET /api/v1/weather
  Then the service responds with HTTP 502
  And the response body contains "error" as true
```

### 5.7 Health Check

```gherkin
Scenario: Health check returns OK
  When a client sends GET /health
  Then the service responds with HTTP 200
  And the response body "status" is "ok"
```

### 5.8 Unknown Route

```gherkin
Scenario: Request to undefined route
  When a client sends GET /api/v1/nonexistent
  Then the service responds with HTTP 404
  And the response body contains "error" as true
```

---

## 6. Non-Functional Requirements

| Metric | Target | Notes |
|---|---|---|
| Throughput | 100,000 requests/hour (~28 req/sec) | Sustained average load |
| Latency (P95) | < 500ms | Dominated by upstream round-trip |
| Availability | 99.99% (aspirational) | Capped by upstream provider; no SLA from Open-Meteo |
| Upstream timeout | 3,000ms | Abort and return 502 if exceeded |
| Numeric precision | 1 decimal place | All converted values rounded consistently |
| Port | Configurable via `PORT` env var, default `3000` | Standard Express convention |

---

## 7. Implementation Task Breakdown

### Layer 1: Project Scaffolding

| Task | Description |
|---|---|
| 1.1 | Initialize Node.js project with `package.json`. |
| 1.2 | Install production dependencies: `express`. |
| 1.3 | Install dev dependencies: `jest`, `supertest`. |
| 1.4 | Configure Jest in `package.json` (`test` script). |
| 1.5 | Create project directory structure (see Section 7.1). |
| 1.6 | Create `Dockerfile` for containerized deployment. |

### Layer 2: Conversion Logic (Pure Functions, Zero Dependencies)

| Task | Description |
|---|---|
| 2.1 | Implement `celsiusToFahrenheit(celsius)` — returns `number` rounded to 1 decimal. |
| 2.2 | Implement `kmhToMs(kmh)` — returns `number` rounded to 1 decimal. |
| 2.3 | Both functions must be exported from a single module (`converters/unitConverter.js`). |

### Layer 3: Unit Tests for Conversion Logic

| Task | Description |
|---|---|
| 3.1 | Test `celsiusToFahrenheit` with all reference values from Section 4.1. |
| 3.2 | Test `kmhToMs` with all reference values from Section 4.2. |
| 3.3 | Test edge cases: negative values, zero, very large numbers. |
| 3.4 | Test that output is always a number (not NaN, not Infinity for valid input). |

### Layer 4: External Fetching Layer (Upstream Client)

| Task | Description |
|---|---|
| 4.1 | Implement `fetchWeatherData()` in `clients/openMeteoClient.js`. |
| 4.2 | Use `fetch` (Node.js built-in) or a lightweight HTTP client. |
| 4.3 | Hardcode the Open-Meteo URL as a module-level constant. |
| 4.4 | Enforce a 3,000ms request timeout via `AbortController` with `setTimeout`. |
| 4.5 | Validate the upstream response: assert HTTP 2xx status, parse JSON, verify `current_weather` object exists with required fields (`temperature`, `windspeed`, `time`). |
| 4.6 | On any failure (timeout, non-2xx, parse error, missing fields), throw a descriptive error that the service layer can catch. |

### Layer 5: Service Orchestration Layer

| Task | Description |
|---|---|
| 5.1 | Implement `getWeather()` in `services/weatherService.js`. |
| 5.2 | Call `fetchWeatherData()` to get raw upstream data. |
| 5.3 | Extract `temperature`, `windspeed`, and `time` from the raw response. |
| 5.4 | Call `celsiusToFahrenheit()` and `kmhToMs()` to compute converted values. |
| 5.5 | Assemble and return the flat response object matching the contract in Section 3.1. |

### Layer 6: API Routing Layer

| Task | Description |
|---|---|
| 6.1 | Create Express app in `app.js` (exported for testing, no `.listen()`). |
| 6.2 | Register `GET /api/v1/weather` route: call `getWeather()`, return 200 with JSON on success, catch errors and return 502 with the defined error body. |
| 6.3 | Register `GET /health` route: return 200 with `{ "status": "ok" }`. |
| 6.4 | Register catch-all 404 handler for undefined routes. |
| 6.5 | Create `server.js` entry point: import `app`, call `.listen()` on configured port. |

### Layer 7: Integration Tests

| Task | Description |
|---|---|
| 7.1 | Test `GET /api/v1/weather` success path: mock upstream client to return valid data, assert 200 response matches contract schema and conversion accuracy. |
| 7.2 | Test `GET /api/v1/weather` upstream timeout: mock upstream client to simulate timeout, assert 502 response matches error contract. |
| 7.3 | Test `GET /api/v1/weather` upstream 500: mock upstream client to return 500, assert 502. |
| 7.4 | Test `GET /api/v1/weather` malformed upstream response: mock upstream to return invalid JSON, assert 502. |
| 7.5 | Test `GET /api/v1/weather` missing fields: mock upstream to return JSON without `current_weather`, assert 502. |
| 7.6 | Test `GET /health` returns 200 with `{ "status": "ok" }`. |
| 7.7 | Test unknown route returns 404 with error body. |

### Layer 8: Containerization

| Task | Description |
|---|---|
| 8.1 | Write `Dockerfile`: multi-stage build, Node.js LTS base, non-root user, expose configured port. |
| 8.2 | Create `.dockerignore` to exclude `node_modules`, test files, and documentation. |

### 7.1 Project Directory Structure

```
weather-api/
├── src/
│   ├── app.js
│   ├── server.js
│   ├── routes/
│   │   └── weather.js
│   ├── services/
│   │   └── weatherService.js
│   ├── clients/
│   │   └── openMeteoClient.js
│   └── converters/
│       └── unitConverter.js
├── tests/
│   ├── unit/
│   │   └── unitConverter.test.js
│   └── integration/
│       └── weather.test.js
├── Dockerfile
├── .dockerignore
├── package.json
└── README.md
```

---

## 8. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Open-Meteo API downtime exceeds 52 min/year, breaching 99.99% target | Medium | High | Accepted risk. No caching by stakeholder decision. Monitor upstream availability; revisit caching decision if SLA breaches occur. |
| Open-Meteo rate-limits requests at ~28 req/sec sustained | Medium | High | Monitor for HTTP 429 responses. If triggered, revisit no-caching decision or negotiate with Open-Meteo. |
| Open-Meteo changes response schema without notice | Low | Medium | Upstream response validation (Layer 4, Task 4.5) will catch schema changes and return clean 502 rather than corrupted data. |
| Network latency to Open-Meteo exceeds 500ms intermittently | Medium | Low | Accepted within relaxed P95 target. 3s timeout prevents hung requests. |

---

*Document version: 1.0*
*Status: Approved for implementation handoff*
*All requirements verified against strict constraints: Open-Meteo URL ✓, dual-unit conversion ✓, mandatory unit testing ✓*

Critical Open Questions -- Require Stakeholder Resolution
Q1: Output Unit Pairs -- Explicit Definition Required
The constraint says "output temperature and wind speed in two different units." This is ambiguous. I need you to confirm the exact pairs:

Temperature: The source gives Celsius. The second unit -- is it Fahrenheit or Kelvin? These are not interchangeable choices; Kelvin is typical for scientific APIs, Fahrenheit for consumer-facing US audiences. Which is it, and why? Understanding the downstream consumer determines the correct choice.
Wind speed: The source gives km/h. The second unit -- is it mph, m/s, or knots? Again, m/s is SI-standard for meteorological use, mph is US consumer, knots is aviation. Who is consuming this data?
Q2: API Response Contract -- Structural Design
How should the dual-unit data be presented in the response payload? There are at least three valid approaches, each with different trade-offs:

Option A: Flat payload. All units in a single flat JSON object (e.g., temperature_celsius, temperature_fahrenheit, windspeed_kmh, windspeed_mph). Simple, but rigid.
Option B: Nested by unit system. Two sub-objects like metric: { ... } and imperial: { ... }. Cleaner separation, easier for clients to pick one system.
Option C: Query-parameter driven. Client specifies ?units=metric or ?units=imperial and gets only one system back. More RESTful, but doubles the acceptance criteria surface.
Which do you want, and what is the reasoning? I need to understand who the API consumers are to recommend correctly.

Q3: Error Handling Strategy -- Upstream Failure
The Open-Meteo API is a third-party external dependency. It will fail at some point -- timeouts, rate limits, 5xx errors, malformed responses. I need explicit decisions on:

Should the service return a cached/stale response when Open-Meteo is unreachable, or should it fail fast with an appropriate error code?
If caching: what is the maximum acceptable staleness (TTL)? 5 minutes? 15 minutes? 1 hour?
If fail-fast: what is the exact HTTP status code and error body the service should return? A generic 502 Bad Gateway? A structured error JSON?
Timeouts: What is the maximum acceptable latency for the upstream call before we abort? 2 seconds? 5 seconds?
Q4: Non-Functional Requirements -- Quantified
I will not accept hand-wavy NFRs. I need numbers:

Expected request volume: How many requests per second/minute/hour does this service need to handle? This directly impacts whether we need caching, connection pooling, or can get away with a trivial synchronous handler.
Latency SLA: What is the P95/P99 response time target? Under 200ms? Under 500ms? This determines whether upstream call caching is a hard requirement vs. a nice-to-have.
Availability target: 99.9%? 99.99%? This determines whether we need health checks, circuit breakers, and retry logic, or if a simple service restart suffices.
Q5: Tech Stack Selection -- Justified, Not Arbitrary
The prompt says "unspecified." Before I commit to a framework, I need to know:

What does the team currently maintain and deploy? Picking Go when the team only knows Python is an operational liability, not a technical win.
What is the deployment target? A container on Kubernetes? A serverless function (AWS Lambda, GCP Cloud Run)? A bare VM? This constrains framework choice significantly.
Does this service need to coexist with or be consumed by other internal services? If so, are there organizational standards for API contracts (OpenAPI spec compliance, shared proto definitions, etc.)?
Q6: Scope Boundary -- What This Service Is NOT
To prevent scope creep, I want to confirm:

This service does not store historical weather data. Correct?
This service does not allow configurable latitude/longitude from the client. The coordinates are hardcoded per the constraint. Correct?
This service does not require authentication or authorization. Correct?
There is no requirement for rate-limiting on our own endpoint. Correct?



Q1:
Fahrenheit
m/s

Q2:
Option A

Q3:
Fail-fast, with 502 Bad Gateway

Q4:
100000 requests per hour. Response target of under 500ms. 99.99% availability target.

Q5:
Use express. Container for deployment. No need to coexist.

Q6:
It does not store historical data.
No need for these configurations
No authentication or authorization needed.
No rate-limiting.


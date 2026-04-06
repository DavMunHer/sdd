# Project Development Lifecycle: Weather Data REST API

This repository documents the end-to-end development process for the Weather Data REST API service. The project followed a structured "Specification-Driven Development" (SDD) approach, moving from initial research to a fully implemented and tested microservice.

## Development Progress & Documentation

The following files track the evolution of the project:

### 1. Initial Investigation
- **[deep-research.md](./deep-research.md)**: Contains the initial investigation and research into the SDD methodology and the specific requirements for the weather service proxy.

### 2. Specification Gathering & Prompt Engineering
- **[spec-gathering-sub-agent-prompt-generation.md](./spec-gathering-sub-agent-prompt-generation.md)**: A general-purpose prompt designed to guide a sub-agent in creating standardized `spec.md` files for any given project.
- **[spec-gathering-specific-prompt.md](./spec-gathering-specific-prompt.md)**: An adapted version of the general prompt, customized with specific constraints and context for the Weather API project.
- **[questions-for-gathering-prompt.md](./questions-for-gathering-prompt.md)**: The set of clarifying questions posed by the agent to the stakeholder to resolve ambiguities before drafting the final specification.

### 3. Final Specification
- **[spec.md](./spec.md)**: The comprehensive, approved technical specification. It defines the API contract, unit conversion logic, architecture, and acceptance criteria.

### 4. Implementation Planning
- **[final-prompt.md](./final-prompt.md)**: The implementation plan and final prompt used to generate the project code. It breaks down the build into 9 logical steps.

### 5. Final Implementation
- **[weather-api/](./weather-api/)**: The completed Express.js microservice.
- **[weather-api README](./weather-api/README.md)**: Detailed instructions on how to install, test, and run the Weather API service, including Docker instructions.

---

## Technical Summary
The resulting application is a Node.js microservice that transforms Valencia weather data from the Open-Meteo API into a dual-unit JSON format. It features 100% test coverage and is fully containerized.

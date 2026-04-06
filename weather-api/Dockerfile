# Stage 1: Build & Dependency Installation
FROM node:lts-alpine AS builder

WORKDIR /app

# Copy package files and install production dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Stage 2: Runtime
FROM node:lts-alpine AS runtime

WORKDIR /app

# Create and use a non-root user for security
RUN addgroup -S weatheruser && adduser -S weatheruser -G weatheruser
USER weatheruser

# Copy production node_modules from builder
COPY --from=builder /app/node_modules ./node_modules
# Copy source code and package files
COPY package.json ./
COPY src/ ./src/

# Standard port for Express API
EXPOSE 3000

# Entry point
CMD ["node", "src/server.js"]

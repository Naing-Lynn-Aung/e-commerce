# Stage 1: Build
FROM node:18-alpine AS builder

# Install dependencies for building
WORKDIR /backend
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . ./

# Set dummy DATABASE_URL for Prisma config validation
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"

# Generate Prisma client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# Stage 2: Production image
FROM node:18-alpine

WORKDIR /backend

# Install only production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy built code from builder
COPY --from=builder /backend/dist ./dist
COPY --from=builder /backend/prisma ./prisma

COPY --from=builder /backend/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /backend/node_modules/@prisma ./node_modules/@prisma

# Set environment variable for production
ENV NODE_ENV=production

# Generate Prisma client again with real DATABASE_URL
RUN npx prisma generate

# Expose port (Render will set PORT env variable automatically)
EXPOSE 3333

# Start command - run migrations then start the app
CMD npx prisma migrate deploy && node dist/src/main.js
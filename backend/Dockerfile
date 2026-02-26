FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies needed for node-gyp and onnxruntime
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate --schema=src/prisma/schema.prisma
RUN npm run build

FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/src/prisma ./src/prisma

# Ensure uploads directory exists
RUN mkdir -p src/uploads

EXPOSE 3000

# Start command
CMD ["npm", "run", "dev"]

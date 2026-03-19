# Node.js 20 LTS
FROM node:20-slim

# Install build tools for native modules (better-sqlite3)
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files and install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Create directory for persistent data
RUN mkdir -p /data

# Expose the port Railway provides via $PORT
EXPOSE ${PORT:-5000}

# Start the production server
CMD ["npm", "start"]

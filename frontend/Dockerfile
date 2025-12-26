FROM node:20-alpine

# Set working directory
WORKDIR /home/node/app

# Copy and install dependencies
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

# Build ARG declarations (for build-time secret injection)
ARG VITE_APP_API_KEY
ARG VITE_AUTH_DOMAIN
ARG VITE_PROJECT_ID
ARG VITE_STORAGE_BUCKET
ARG VITE_MESSAGE_SENDID
ARG VITE_APP_ID
ARG VITE_MEASUREMENT_ID
ARG VITE_API_BASE_URL

# Export as ENV (optional/for debug, but not needed by Vite for build)
ENV VITE_APP_API_KEY=$VITE_APP_API_KEY
ENV VITE_AUTH_DOMAIN=$VITE_AUTH_DOMAIN
ENV VITE_PROJECT_ID=$VITE_PROJECT_ID
ENV VITE_STORAGE_BUCKET=$VITE_STORAGE_BUCKET
ENV VITE_MESSAGE_SENDID=$VITE_MESSAGE_SENDID
ENV VITE_APP_ID=$VITE_APP_ID
ENV VITE_MEASUREMENT_ID=$VITE_MEASUREMENT_ID
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

# Build the production build (envs get injected here)
RUN npm run build

# (Optional) Prune dev dependencies (Speeds up final image size)
RUN npm prune --production

# Expose the Cloud Run port (default is $PORT, fallback 3000)
EXPOSE 3000

# Serve built static files using serve
ENTRYPOINT ["sh", "-c", "npx serve -s dist -l ${PORT:-3000}"]
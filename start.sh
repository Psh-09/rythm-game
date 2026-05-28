#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

# Build frontend
echo "▶ Building frontend..."
cd frontend && npm run build
cd ..

# Build backend
echo "▶ Building backend..."
cd backend && npm run build
cd ..

# Kill any process on port 3000
lsof -ti:3000 | xargs kill -9 2>/dev/null || true

# Start production server
echo "▶ Starting production server on http://localhost:3000"
cd backend
PORT=3000 NODE_ENV=production node dist/index.js

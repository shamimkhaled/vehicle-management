#!/usr/bin/env bash
set -e

echo "=========================================================="
echo "🚗 Starting GarageHub BD (Django DRF + Next.js PWA)"
echo "=========================================================="

# 1. Start Django Backend in background
echo "[1/2] Starting Django REST Framework Backend on port 8000..."
cd "$(dirname "$0")/backend"
./venv/bin/python manage.py migrate
./venv/bin/python manage.py seed_data
./venv/bin/python manage.py runserver 0.0.0.0:8000 &
BACKEND_PID=$!

# Trap Ctrl+C to kill both
trap "kill $BACKEND_PID 2>/dev/null; exit 0" INT TERM EXIT

# 2. Start Next.js PWA Frontend
echo "[2/2] Starting Next.js PWA Frontend on port 3000..."
cd "../frontend"
npx next dev --webpack -p 3000

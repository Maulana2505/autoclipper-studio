#!/bin/bash
source /data/autoclipper/venv/bin/activate
cd /data/autoclipper/backend
echo "Menjalankan InstaBox Smart Auto-Clipper Backend di port 8000..."
uvicorn main:app --host 0.0.0.0 --port 8000

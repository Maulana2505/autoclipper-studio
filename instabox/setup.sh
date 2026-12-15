#!/bin/bash
set -e

echo "=== 1. Menyiapkan Direktori Persisten di /data/autoclipper ==="
mkdir -p /data/autoclipper/{backend,remotion,workspace,bgm}
cd /data/autoclipper

echo "=== 2. Install FFmpeg, Python, & Dependensi Chromium untuk Remotion ==="
sudo apt-get update && sudo apt-get install -y ffmpeg python3-venv python3-pip curl unzip git \
  libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 \
  libxdamage1 libxrandr2 libgbm1 libasound2

echo "=== 3. Setup Python Virtual Environment & Smart AI Libraries ==="
python3 -m venv /data/autoclipper/venv
source /data/autoclipper/venv/bin/activate
pip install --upgrade pip
pip install fastapi uvicorn yt-dlp faster-whisper numpy scipy soundfile google-genai openai pydantic python-multipart

echo "=== 4. Salin Backend & Setup Remotion Engine ==="
cp -r ~/autoclipper-studio/instabox/backend/* /data/autoclipper/backend/

cd /data/autoclipper/remotion
if [ ! -f "package.json" ]; then
  npx create-video@latest . --template blank --yes
  npm install
fi
cp -r ~/autoclipper-studio/instabox/remotion/src/* /data/autoclipper/remotion/src/

echo "=== SETUP SELESAI! Jalankan backend dengan /data/autoclipper/start.sh ==="

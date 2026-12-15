# Smart Auto-Clipper & Multi-POV Studio (InstaBox + Web Studio)

Aplikasi auto-clipping cerdas tanpa batas durasi video YouTube dengan fitur Multi-POV Auto-Sync (mabar), Smart Auto-Cut (hapus jeda hening & auto-switch kamera), Dual Video Engine (`9:16` & `16:9`), Custom Hook bebas, dan Editor Subtitle per-kata.

## Struktur Folder
- `instabox/` — Backend FastAPI (`yt-dlp`, `Faster-Whisper`, Multi-POV Audio Sync, Cloud LLM Gemini/Groq/OpenRouter) & Remotion Headless Renderer.
- `web-studio/` — Antarmuka Web Studio lokal (`React` + `Tailwind` + `@remotion/player` Live Preview + 5 Menu Edit Lengkap).

## Cara Instalasi & Menjalankan

### 1. Di Server InstaBox
1. Unggah folder `autoclipper-studio` ke home directory InstaBox (`~/autoclipper-studio`).
2. Jalankan skrip instalasi sekali saja:
   ```bash
   chmod +x ~/autoclipper-studio/instabox/setup.sh
   ~/autoclipper-studio/instabox/setup.sh
   ```
3. Jalankan server backend:
   ```bash
   chmod +x ~/autoclipper-studio/instabox/start.sh
   /data/autoclipper/start.sh
   ```
4. Hubungkan port InstaBox ke laptop lokal Anda:
   ```bash
   instabox port-forward <nama-instabox-anda> 8000:8000
   ```

### 2. Di Laptop Lokal (Web Studio)
1. Masuk ke folder `web-studio`:
   ```bash
   cd autoclipper-studio/web-studio
   npm install
   npm run dev
   ```
2. Buka `http://localhost:3000` di browser, tempel 1–3 link YouTube dan API Key LLM gratis Anda (Google AI Studio / Groq / OpenRouter), lalu klik **Smart Detect**.

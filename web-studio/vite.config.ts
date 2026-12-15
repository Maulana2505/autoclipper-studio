import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const execFileAsync = promisify(execFile);

async function runYtDlp(args: string[]) {
  const candidates: Array<[string, string[]]> = [
    ['yt-dlp', args],
    ['python', ['-m', 'yt_dlp', ...args]],
    ['python3', ['-m', 'yt_dlp', ...args]],
  ];
  let lastErr: any;
  for (const [cmd, cmdArgs] of candidates) {
    try {
      await execFileAsync(cmd, cmdArgs, { maxBuffer: 20 * 1024 * 1024 });
      return;
    } catch (e: any) {
      lastErr = e;
      if (e?.code === 'ENOENT') continue;
      throw e;
    }
  }
  throw new Error(
    'yt-dlp belum terpasang di laptop. Jalankan di terminal laptop: pip install yt-dlp (atau winget install yt-dlp). ' +
      (lastErr?.message || '')
  );
}

function localYtDlpBridge(): Plugin {
  return {
    name: 'local-ytdlp-bridge',
    configureServer(server) {
      server.middlewares.use('/local-api/fetch-and-upload', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const body = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
          const { backendUrl, jobId, url, mode, filename, startSec, endSec } = body;

          const tmpPath = path.join(os.tmpdir(), `autoclipper_${Date.now()}_${path.basename(filename)}`);
          let args: string[] = [];
          if (mode === 'audio') {
            args = ['-f', 'bestaudio[ext=m4a]/bestaudio', '--no-playlist', '-o', tmpPath, url];
          } else if (mode === 'preview') {
            args = [
              '-f',
              'bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]',
              '--download-sections',
              `*${startSec}-${endSec}`,
              '--force-keyframes-at-cuts',
              '-o',
              tmpPath,
              url,
            ];
          } else {
            args = [
              '-f',
              'bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]',
              '--download-sections',
              `*${startSec}-${endSec}`,
              '--force-keyframes-at-cuts',
              '-o',
              tmpPath,
              url,
            ];
          }

          await runYtDlp(args);

          const fileBuf = await fs.promises.readFile(tmpPath);
          const form = new FormData();
          form.append('job_id', jobId);
          form.append('filename', filename);
          form.append('file', new Blob([fileBuf]), filename);

          const uploadRes = await fetch(`${backendUrl.replace(/\/$/, '')}/api/upload-source`, {
            method: 'POST',
            body: form,
          });
          await fs.promises.unlink(tmpPath).catch(() => {});

          if (!uploadRes.ok) {
            throw new Error(`Upload ke InstaBox gagal (${uploadRes.status}): ${await uploadRes.text()}`);
          }

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true }));
        } catch (err: any) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err?.message || String(err) }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localYtDlpBridge()],
});

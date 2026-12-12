// Copia o site (a mesma versão publicada no GitHub Pages) para www/, que vai dentro do app.
import { rmSync, mkdirSync, cpSync, existsSync } from 'node:fs';
const out = 'www';
const files = ['index.html', 'app.js', 'privacidade.html', 'termos.html', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'vendor'];
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of files) if (existsSync(f)) cpSync(f, `${out}/${f}`, { recursive: true });
console.log('www/ pronto');

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const publicDir = path.join(clientDir, 'public');
const distDir = path.join(clientDir, 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(distDir)) {
  console.error('[inject-pwa] client/dist no existe; ejecuta expo export --platform web primero.');
  process.exit(1);
}

// Copiar todos los archivos PWA de client/public -> client/dist
if (fs.existsSync(publicDir)) {
  for (const file of fs.readdirSync(publicDir)) {
    fs.copyFileSync(path.join(publicDir, file), path.join(distDir, file));
  }
}

if (fs.existsSync(indexHtmlPath)) {
  let html = fs.readFileSync(indexHtmlPath, 'utf8');

  // Asegurar viewport-fit=cover para pantallas con notch / Dynamic Island en iPhone
  html = html.replace(
    /<meta name="viewport"[^>]*>/i,
    '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
  );

  const pwaHeadTags = `
    <meta name="theme-color" content="#F9F9F7" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="AmigoLector" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <style id="amigolector-pwa-ios">
      html, body {
        background-color: #F9F9F7;
        -webkit-tap-highlight-color: transparent;
      }
      @media all and (display-mode: standalone) {
        body {
          box-sizing: border-box;
          padding-top: env(safe-area-inset-top);
          padding-bottom: env(safe-area-inset-bottom);
        }
      }
    </style>
  `;

  if (!html.includes('rel="manifest"')) {
    html = html.replace('</head>', `${pwaHeadTags}\n  </head>`);
  }

  fs.writeFileSync(indexHtmlPath, html, 'utf8');
  console.log('[inject-pwa] PWA meta tags, manifest, icons y sw.js listos en client/dist');
}

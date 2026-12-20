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
      html.amigolector-pwa #amigolector-get-app-card {
        display: none !important;
      }
      @media all and (display-mode: standalone),
             all and (display-mode: fullscreen),
             all and (display-mode: minimal-ui),
             all and (display-mode: window-controls-overlay) {
        body {
          box-sizing: border-box;
          padding-top: env(safe-area-inset-top);
          padding-bottom: env(safe-area-inset-bottom);
        }
        #amigolector-get-app-card {
          display: none !important;
        }
      }
    </style>
    <script id="amigolector-pwa-detect">
      (function () {
        try {
          var nav = window.navigator || {};
          var ua = nav.userAgent || '';
          var mm = function (q) {
            return Boolean(window.matchMedia && window.matchMedia(q).matches);
          };
          var params = new URLSearchParams(window.location.search || '');
          var isIosDevice = /iPhone|iPad|iPod/i.test(ua) || (nav.platform === 'MacIntel' && (nav.maxTouchPoints || 0) > 1);
          var isIosStandaloneUa = isIosDevice && /AppleWebKit/i.test(ua) && !/Safari|CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|WhatsApp|Line|Twitter/i.test(ua);
          var isPwa =
            nav.standalone === true ||
            mm('(display-mode: standalone)') ||
            mm('(display-mode: fullscreen)') ||
            mm('(display-mode: minimal-ui)') ||
            mm('(display-mode: window-controls-overlay)') ||
            (document.referrer || '').indexOf('android-app://') === 0 ||
            params.get('source') === 'pwa' ||
            window.sessionStorage.getItem('amigolector_pwa_mode') === '1' ||
            isIosStandaloneUa;
          if (isPwa) {
            window.__AMIGOLECTOR_IS_PWA__ = true;
            window.sessionStorage.setItem('amigolector_pwa_mode', '1');
            document.documentElement.classList.add('amigolector-pwa');
          }
        } catch (e) {}
      })();
    </script>
  `;

  if (!html.includes('rel="manifest"')) {
    html = html.replace('</head>', `${pwaHeadTags}\n  </head>`);
  }

  fs.writeFileSync(indexHtmlPath, html, 'utf8');
  console.log('[inject-pwa] PWA meta tags, manifest, icons y sw.js listos en client/dist');
}

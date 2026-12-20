const fs = require('node:fs');
const path = require('node:path');
const {
  withAndroidColors,
  withAndroidStyles,
  withDangerousMod,
  withMainActivity,
} = require('@expo/config-plugins');

const SPLASH_BG = '#FAF7F2';

module.exports = function withCleanSplash(config) {
  // 1. Color de fondo cálido en res/values/colors.xml
  config = withAndroidColors(config, (cfg) => {
    const colors = cfg.modResults.resources.color || [];
    const existing = colors.find((c) => c.$ && c.$.name === 'splashscreen_background');
    if (existing) {
      existing._ = SPLASH_BG;
    } else {
      colors.push({ $: { name: 'splashscreen_background' }, _: SPLASH_BG });
    }
    cfg.modResults.resources.color = colors;
    return cfg;
  });

  // 2. Estilos base en res/values/styles.xml (AppTheme + Theme.App.SplashScreen)
  config = withAndroidStyles(config, (cfg) => {
    const styles = cfg.modResults.resources.style || [];

    const appTheme = styles.find((s) => s.$ && s.$.name === 'AppTheme');
    if (appTheme) {
      appTheme.item = appTheme.item || [];
      const bgItem = appTheme.item.find((i) => i.$ && i.$.name === 'android:windowBackground');
      if (bgItem) {
        bgItem._ = '@color/splashscreen_background';
      } else {
        appTheme.item.push({
          $: { name: 'android:windowBackground' },
          _: '@color/splashscreen_background',
        });
      }
    }

    const splashStyle = styles.find((s) => s.$ && s.$.name === 'Theme.App.SplashScreen');
    if (splashStyle) {
      splashStyle.item = [
        { $: { name: 'android:windowBackground' }, _: '@color/splashscreen_background' },
        {
          $: { name: 'android:windowSplashScreenBackground', 'tools:targetApi': '31' },
          _: '@color/splashscreen_background',
        },
        {
          $: { name: 'android:windowSplashScreenAnimatedIcon', 'tools:targetApi': '31' },
          _: '@drawable/splash_empty',
        },
        {
          $: { name: 'android:windowSplashScreenIconBackgroundColor', 'tools:targetApi': '31' },
          _: '@color/splashscreen_background',
        },
        {
          $: { name: 'android:windowSplashScreenAnimationDuration', 'tools:targetApi': '31' },
          _: '0',
        },
      ];
    }

    return cfg;
  });

  // 3. Drawable vacío real, values-v31 (Android 12+), values-night y limpieza de splashscreen_logo.png
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot;
      const resDir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');

      // 3a. Drawable XML transparente 1dp x 1dp (evita fallback al icono de la app en Android 12+/One UI)
      const drawableDir = path.join(resDir, 'drawable');
      fs.mkdirSync(drawableDir, { recursive: true });
      fs.writeFileSync(
        path.join(drawableDir, 'splash_empty.xml'),
        `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="#00000000" />
  <size android:width="1dp" android:height="1dp" />
</shape>
`,
        'utf8'
      );

      // 3b. Tema específico de Android 12+ (API 31+): omite por completo la animación nativa del sistema
      const valuesV31Dir = path.join(resDir, 'values-v31');
      fs.mkdirSync(valuesV31Dir, { recursive: true });
      fs.writeFileSync(
        path.join(valuesV31Dir, 'styles.xml'),
        `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowIsTranslucent">true</item>
    <item name="android:windowBackground">@color/splashscreen_background</item>
    <item name="android:windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="android:windowSplashScreenAnimatedIcon">@drawable/splash_empty</item>
    <item name="android:windowSplashScreenIconBackgroundColor">@color/splashscreen_background</item>
    <item name="android:windowSplashScreenAnimationDuration">0</item>
  </style>
</resources>
`,
        'utf8'
      );

      // 3c. Color en modo oscuro para evitar destello negro al iniciar
      const valuesNightDir = path.join(resDir, 'values-night');
      fs.mkdirSync(valuesNightDir, { recursive: true });
      fs.writeFileSync(
        path.join(valuesNightDir, 'colors.xml'),
        `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <color name="splashscreen_background">${SPLASH_BG}</color>
</resources>
`,
        'utf8'
      );

      // 3d. Reemplazar los splashscreen_logo.png por defecto de la plantilla Expo con PNG transparente 1x1
      const blankPng = path.join(projectRoot, 'assets', 'splash-blank.png');
      if (fs.existsSync(blankPng)) {
        for (const entry of fs.readdirSync(resDir)) {
          if (entry.startsWith('drawable')) {
            const candidate = path.join(resDir, entry, 'splashscreen_logo.png');
            if (fs.existsSync(candidate)) {
              fs.copyFileSync(blankPng, candidate);
            }
          }
        }
      }

      return cfg;
    },
  ]);

  // 4. Descartar de inmediato la vista de salida del SplashScreen en Android 12+
  config = withMainActivity(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('setOnExitAnimationListener')) {
      contents = contents.replace(
        'super.onCreate(null)',
        `super.onCreate(null)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      splashScreen.setOnExitAnimationListener { splashScreenView ->
        splashScreenView.remove()
      }
    }`
      );
      cfg.modResults.contents = contents;
    }
    return cfg;
  });

  return config;
};

const { withAndroidColors, withAndroidStyles } = require('@expo/config-plugins');

const SPLASH_BG = '#FAF7F2';

module.exports = function withCleanSplash(config) {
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

  config = withAndroidStyles(config, (cfg) => {
    const styles = cfg.modResults.resources.style || [];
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
          _: '@android:color/transparent',
        },
        {
          $: { name: 'android:windowSplashScreenIconBackgroundColor', 'tools:targetApi': '31' },
          _: '@android:color/transparent',
        },
        {
          $: { name: 'android:windowSplashScreenAnimationDuration', 'tools:targetApi': '31' },
          _: '0',
        },
      ];
    }
    return cfg;
  });

  return config;
};

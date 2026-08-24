const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Disable COOP/COEP headers for Expo web server to allow Google Auth popup to work
if (!config.server) {
  config.server = {};
}
const originalEnhanceMiddleware = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (metroMiddleware, server) => {
  if (originalEnhanceMiddleware) {
    metroMiddleware = originalEnhanceMiddleware(metroMiddleware, server);
  }
  return (req, res, next) => {
    const originalSetHeader = res.setHeader;
    res.setHeader = function (key, value) {
      if (
        key.toLowerCase() === 'cross-origin-opener-policy' || 
        key.toLowerCase() === 'cross-origin-embedder-policy'
      ) {
        return;
      }
      return originalSetHeader.call(this, key, value);
    };
    return metroMiddleware(req, res, next);
  };
};

module.exports = config;

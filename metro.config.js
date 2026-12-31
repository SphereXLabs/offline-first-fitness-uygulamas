const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Yalnızca web önizlemesi: expo-sqlite'ın wasm sürümü bu dosya türünü ve başlıkları ister.
if (!config.resolver.assetExts.includes('wasm')) config.resolver.assetExts.push('wasm');
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;

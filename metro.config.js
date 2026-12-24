const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// In the browser expo-sqlite is a .wasm file
config.resolver.assetExts.push('wasm');

module.exports = config;

import type { ConfigContext, ExpoConfig } from 'expo/config';

// Most settings live in app.json. This only adds the web base path used when the site is
// served from a sub-folder, e.g. GitHub Pages: https://<user>.github.io/<repo>/
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});

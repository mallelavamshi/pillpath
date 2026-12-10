import type { CapacitorConfig } from '@capacitor/cli';

// The Android app ships the same web build (dist/) as the hosted site, graph included, so it works in airplane mode.
const config: CapacitorConfig = {
  appId: 'ai.pillpath',
  appName: 'PillPath',
  webDir: 'dist',
  server: { androidScheme: 'https' },
  android: { backgroundColor: '#1B2433' },
};

export default config;

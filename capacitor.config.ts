import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.farish.xborgcompanion',
  appName: 'X.Borg Companion',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F2EA',
  },
};

export default config;

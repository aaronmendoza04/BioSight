/// <reference types="@capacitor/background-runner" />

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.biosight.app',
  appName: 'BioSight',
  webDir: 'out',

  plugins: {
    BackgroundRunner: {
      label: 'com.biosight.notifications',
      src: 'runners/background.js',
      event: 'checkNotifications',
      repeat: true,
      interval: 15,
      autoStart: true,
    },
  },
};

export default config;

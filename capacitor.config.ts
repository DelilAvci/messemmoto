import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.messem.system',
  appName: 'ME&SEM Yönetim Sistemi',
  webDir: 'dist',
  plugins: {
    Camera: {
      permissions: ['camera']
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#9333EA',
      sound: 'beep.wav'
    }
  }
};

export default config;

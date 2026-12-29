import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.kantor.assetflow',
  appName: 'AssetFlow',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
    cleartext: true,
    allowNavigation: ['192.168.4.7', '192.168.4.*'],
    // Opsional: aktifkan baris di bawah jika APK ingin langsung memuat live web dari server kantor:
    // url: 'http://192.168.4.7',
  },
  android: {
    allowMixedContent: true,
  },
};

export default config;

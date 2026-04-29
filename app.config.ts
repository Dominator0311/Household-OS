import { ExpoConfig, ConfigContext } from 'expo/config';

const APP_ENV = process.env.APP_ENV || 'development';

const envConfig = {
  development: {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    sentryDsn: process.env.SENTRY_DSN || '',
  },
  staging: {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    sentryDsn: process.env.SENTRY_DSN || '',
  },
  production: {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    sentryDsn: process.env.SENTRY_DSN || '',
  },
} as const;

const env = envConfig[APP_ENV as keyof typeof envConfig] || envConfig.development;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Household OS',
  slug: 'household-os',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#F6F2EC',
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.householdos.app',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSPhotoLibraryAddOnlyUsageDescription:
        'Household OS needs permission to save receipt photos to your library.',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      backgroundColor: '#F6F2EC',
    },
    package: 'com.householdos.app',
  },
  web: {
    favicon: './assets/favicon.png',
  },
  scheme: 'household-os',
  plugins: [
    'expo-router',
    'expo-font',
    'expo-secure-store',
    [
      'expo-location',
      {
        locationWhenInUsePermission: 'Household OS needs your location to tag expense locations.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Household OS needs photo access for expense receipts.',
        cameraPermission: 'Household OS needs camera access for expense receipts.',
      },
    ],
    [
      '@sentry/react-native',
      {
        organization: 'household-os',
        project: 'household-os-mobile',
      },
    ],
    '@react-native-community/datetimepicker',
    [
      'expo-build-properties',
      {
        android: {
          targetSdkVersion: 35,
        },
      },
    ],
  ],
  extra: {
    ...env,
    appEnv: APP_ENV,
    eas: {
      projectId: 'e4a74a02-ede5-4a45-abdc-698b59b8616f',
    },
  },
});

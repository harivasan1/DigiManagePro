import firebaseConfigJson from '../../firebase-applet-config.json';

export type AppEnvironment = 'development' | 'staging' | 'production';

const metaEnv: Record<string, string | undefined> =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
    ? ((import.meta as { env?: Record<string, string | undefined> }).env as Record<string, string | undefined>)
    : {};

function resolveEnvironment(): AppEnvironment {
  const raw = metaEnv.VITE_APP_ENV?.toLowerCase();
  if (raw === 'staging') return 'staging';
  if (raw === 'production') return 'production';
  return 'development';
}

export const APP_ENV: AppEnvironment = resolveEnvironment();

export const ENV_CONFIG = {
  env: APP_ENV,
  isDev: APP_ENV === 'development',
  isStaging: APP_ENV === 'staging',
  isProd: APP_ENV === 'production',
  useCloudFunctions: metaEnv.VITE_USE_CLOUD_FUNCTIONS === 'true',
  functionsRegion: metaEnv.VITE_FIREBASE_FUNCTIONS_REGION || 'asia-south1',
  recaptchaEnterpriseSiteKey:
    metaEnv.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY ||
    firebaseConfigJson.recaptchaSiteKey ||
    '',
  useEmulators:
    APP_ENV === 'development' && metaEnv.VITE_USE_FIREBASE_EMULATORS === 'true',
  firebase: {
    apiKey: metaEnv.VITE_FIREBASE_API_KEY || firebaseConfigJson.apiKey,
    authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfigJson.authDomain,
    projectId: metaEnv.VITE_FIREBASE_PROJECT_ID || firebaseConfigJson.projectId,
    appId: metaEnv.VITE_FIREBASE_APP_ID || firebaseConfigJson.appId,
    storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfigJson.storageBucket,
    messagingSenderId:
      metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfigJson.messagingSenderId,
    firestoreDatabaseId:
      metaEnv.VITE_FIREBASE_DATABASE_ID || firebaseConfigJson.firestoreDatabaseId,
  },
} as const;

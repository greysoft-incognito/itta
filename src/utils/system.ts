type ApiEnv = 'dev' | 'stagging' | 'prod';

export function getApiUrl(): string {
  const apiEnv = (import.meta.env.VITE_API_ENV as ApiEnv) || 'dev';

  const DEFAULT = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

  if (import.meta.env.PROD) {
    return import.meta.env.VITE_PROD_API_URL || DEFAULT;
  }

  switch (apiEnv) {
    case 'prod':
      return import.meta.env.VITE_PROD_API_URL || DEFAULT;

    case 'stagging':
      return import.meta.env.VITE_STAGGING_API_URL || DEFAULT;

    case 'dev':
    default:
      return import.meta.env.VITE_DEV_API_URL || DEFAULT;
  }
}

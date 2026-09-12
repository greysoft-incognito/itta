type ApiEnv = 'development' | 'staging' | 'production';

export function getApiUrl(defaultValue: string): string {
  const apiEnv = (import.meta.env.VITE_API_ENV as ApiEnv) || 'dev';

  const DEFAULT = import.meta.env.VITE_API_URL || defaultValue || 'http://localhost:3000/api';

  if (import.meta.env.PROD && apiEnv !== 'staging') {
    return import.meta.env.VITE_PROD_API_URL || DEFAULT;
  }

  switch (apiEnv) {
    case 'production':
      return import.meta.env.VITE_PROD_API_URL || DEFAULT;

    case 'staging':
      return import.meta.env.VITE_STAGING_API_URL || DEFAULT;

    case 'development':
    default:
      return import.meta.env.VITE_DEV_API_URL || DEFAULT;
  }
}

/**
 * Read the .env file
 *
 * @param env
 * @param def
 * @returns
 */
export const env = <X = string, Y = undefined>(
  env: string,
  defaultValue?: Y,
): Y extends undefined ? X : Y => {
  if (!!env && env.includes('API_URL')) {
    return getApiUrl(defaultValue as never) as never;
  }

  if (env.includes('APP_ENV') && import.meta.env.PROD) {
    return 'production' as never;
  }

  let val: string | number | boolean | undefined | null = import.meta.env[env] ?? '';

  if ([true, 'true', 'on', false, 'false', 'off'].includes(val as never)) {
    val = [true, 'true', 'on'].includes(val as never);
  }

  if (!isNaN(Number(val)) && typeof val !== 'boolean' && typeof val !== 'undefined' && val !== '') {
    val = Number(val);
  }

  if (val === '') {
    val = undefined;
  }

  if (val === 'null') {
    val = null;
  }

  val ??= defaultValue as typeof val;

  return val as Y extends undefined ? X : Y;
};

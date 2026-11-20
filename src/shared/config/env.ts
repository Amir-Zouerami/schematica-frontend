interface AppEnv {
  apiBaseUrl: string;
  appName: string;
}

function valueOrFallback(value: string | undefined, fallback: string) {
  return value !== undefined && value.trim().length > 0 ? value : fallback;
}

export const appEnv: AppEnv = {
  apiBaseUrl: valueOrFallback(import.meta.env.VITE_API_BASE_URL, ''),
  appName: valueOrFallback(import.meta.env.VITE_APP_NAME, 'Schematica'),
};

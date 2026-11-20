/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the Schematica API. Empty means same origin, which is what the bundled server uses. */
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_NAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

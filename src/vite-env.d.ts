/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ELE_PIX_KEY?: string;
  readonly VITE_ELE_PIX_NAME?: string;
  readonly VITE_ELE_PIX_CITY?: string;
  readonly VITE_ELA_PIX_KEY?: string;
  readonly VITE_ELA_PIX_NAME?: string;
  readonly VITE_ELA_PIX_CITY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

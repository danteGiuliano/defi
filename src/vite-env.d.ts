/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_HYPERLIQUID_MAINNET_URL: string;
  readonly VITE_HYPERLIQUID_TESTNET_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

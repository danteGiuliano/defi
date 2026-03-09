import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { ethers } from 'ethers';
import { toast } from 'sonner';

export interface ApiKeys {
  uniswap: {
    privateKey: string;
    rpcUrl: string;
    address?: string;
  };
  hyperliquid: {
    privateKey: string;
    address?: string;
    testnet: boolean;
  };
  lastUpdated: string;
}

interface ApiContextType {
  apiKeys: ApiKeys | null;
  isLoading: boolean;
  hasUniswapKeys: boolean;
  hasHyperliquidKeys: boolean;
  saveApiKeys: (keys: Omit<ApiKeys, 'lastUpdated'>) => Promise<void>;
  clearApiKeys: () => void;
  getUniswapPrivateKey: () => string | null;
  getHyperliquidPrivateKey: () => string | null;
  getUniswapRpcUrl: () => string | null;
  isTestnet: () => boolean;
}

const STORAGE_KEY = 'defi_hedge_api_keys';

const ApiContext = createContext<ApiContextType | undefined>(undefined);

function deriveAddressFromPrivateKey(privateKey: string): string | null {
  try {
    if (!privateKey) return null;
    const cleanKey = privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`;
    const wallet = new ethers.Wallet(cleanKey);
    return wallet.address;
  } catch (error) {
    console.error('Error deriving address:', error);
    return null;
  }
}

function validatePrivateKey(key: string): boolean {
  if (!key) return false;
  const cleanKey = key.startsWith('0x') ? key.slice(2) : key;
  return /^[0-9a-fA-F]{64}$/.test(cleanKey);
}

function validateRpcUrl(url: string): boolean {
  if (!url) return true;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function ApiProvider({ children }: { children: React.ReactNode }) {
  const [apiKeys, setApiKeys] = useState<ApiKeys | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setApiKeys(parsed);
      } catch (error) {
        console.error('Error parsing stored API keys:', error);
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const saveApiKeys = useCallback(async (keys: Omit<ApiKeys, 'lastUpdated'>) => {
    const uniswapAddress = deriveAddressFromPrivateKey(keys.uniswap.privateKey);
    const hyperliquidAddress = deriveAddressFromPrivateKey(keys.hyperliquid.privateKey);

    const newKeys: ApiKeys = {
      uniswap: {
        privateKey: keys.uniswap.privateKey,
        rpcUrl: keys.uniswap.rpcUrl,
        address: uniswapAddress || '',
      },
      hyperliquid: {
        privateKey: keys.hyperliquid.privateKey,
        address: hyperliquidAddress || '',
        testnet: keys.hyperliquid.testnet,
      },
      lastUpdated: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(newKeys));
    setApiKeys(newKeys);
    toast.success('API keys guardadas correctamente');
  }, []);

  const clearApiKeys = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setApiKeys(null);
    toast.info('API keys eliminadas');
  }, []);

  const getUniswapPrivateKey = useCallback((): string | null => {
    return apiKeys?.uniswap.privateKey || null;
  }, [apiKeys]);

  const getHyperliquidPrivateKey = useCallback((): string | null => {
    return apiKeys?.hyperliquid.privateKey || null;
  }, [apiKeys]);

  const getUniswapRpcUrl = useCallback((): string | null => {
    return apiKeys?.uniswap.rpcUrl || null;
  }, [apiKeys]);

  const isTestnet = useCallback((): boolean => {
    return apiKeys?.hyperliquid.testnet ?? true;
  }, [apiKeys]);

  const hasUniswapKeys = Boolean(apiKeys?.uniswap.privateKey && validatePrivateKey(apiKeys.uniswap.privateKey));
  const hasHyperliquidKeys = Boolean(apiKeys?.hyperliquid.privateKey && validatePrivateKey(apiKeys.hyperliquid.privateKey));

  return (
    <ApiContext.Provider
      value={{
        apiKeys,
        isLoading,
        hasUniswapKeys,
        hasHyperliquidKeys,
        saveApiKeys,
        clearApiKeys,
        getUniswapPrivateKey,
        getHyperliquidPrivateKey,
        getUniswapRpcUrl,
        isTestnet,
      }}
    >
      {children}
    </ApiContext.Provider>
  );
}

export function useApiKeys() {
  const context = useContext(ApiContext);
  if (context === undefined) {
    throw new Error('useApiKeys must be used within an ApiProvider');
  }
  return context;
}

export { validatePrivateKey, validateRpcUrl };

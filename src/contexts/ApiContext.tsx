'use client';

/* eslint-disable react-refresh/only-export-components */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiKeysService, type ApiKeyRecord, type ApiKeyInput } from '@/services/api';
import { toast } from 'sonner';

export interface ApiKeys {
  uniswap: {
    apiKey: string;
    rpcUrl: string;
  };
  hyperliquid: {
    privateKey: string;
    address?: string;
    testnet: boolean;
  };
  lastUpdated: string;
}

interface TestConnectionParams {
  api_key?: string;
  api_secret?: string;
  rpc_url?: string;
  is_testnet?: boolean;
}

interface ApiContextType {
  // Estado
  apiKeys: ApiKeys | null;
  isLoading: boolean;
  hasUniswapKeys: boolean;
  hasHyperliquidKeys: boolean;
  isTestnetMode: boolean;
  
  // Métodos
  loadApiKeys: () => Promise<void>;
  saveApiKeys: (keys: Omit<ApiKeys, 'lastUpdated'>) => Promise<void>;
  clearApiKeys: (service?: 'uniswap' | 'hyperliquid' | 'all') => Promise<void>;
  testConnection: (service: 'uniswap' | 'hyperliquid', params: TestConnectionParams) => Promise<boolean>;
  
  // Getters para compatibilidad
  getUniswapApiKey: () => string | null;
  getHyperliquidPrivateKey: () => string | null;
  getUniswapRpcUrl: () => string | null;
  isTestnet: () => boolean;
}

const ApiContext = createContext<ApiContextType | undefined>(undefined);

// Validadores
export function validateHyperliquidKey(key: string): { valid: boolean; error?: string } {
  if (!key) return { valid: false, error: 'La clave está vacía' };
  const cleanKey = key.startsWith('0x') ? key.slice(2) : key;
  if (!/^[0-9a-fA-F]{64}$/.test(cleanKey)) {
    return { valid: false, error: 'Debe tener 64 caracteres hexadecimales (0-9, a-f, A-F)' };
  }
  return { valid: true };
}

export function validateUniswapKey(key: string): { valid: boolean; error?: string } {
  if (!key || key.length < 10) {
    return { valid: false, error: 'API Key inválida (mínimo 10 caracteres)' };
  }
  return { valid: true };
}

export function validateRpcUrl(url: string): boolean {
  if (!url) return true;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function ApiProvider({ children }: { children: React.ReactNode }) {
  const [uniswapKeys, setUniswapKeys] = useState<ApiKeyRecord | null>(null);
  const [hyperliquidKeys, setHyperliquidKeys] = useState<ApiKeyRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Cargar keys del backend al iniciar
  const loadApiKeys = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await apiKeysService.getAll();
      if (result.success && result.data) {
        const uniswap = result.data.find(k => k.service_type === 'uniswap');
        const hyperliquid = result.data.find(k => k.service_type === 'hyperliquid');
        setUniswapKeys(uniswap || null);
        setHyperliquidKeys(hyperliquid || null);
      }
    } catch (error) {
      console.error('Error loading API keys:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApiKeys();
  }, [loadApiKeys]);

  // Guardar keys en el backend
  const saveApiKeys = useCallback(async (keys: Omit<ApiKeys, 'lastUpdated'>) => {
    // Validaciones para Uniswap
    if (keys.uniswap.apiKey) {
      const validation = validateUniswapKey(keys.uniswap.apiKey);
      if (!validation.valid) {
        throw new Error(`Uniswap: ${validation.error}`);
      }
    }

    // Validaciones para Hyperliquid
    if (keys.hyperliquid.privateKey) {
      const validation = validateHyperliquidKey(keys.hyperliquid.privateKey);
      if (!validation.valid) {
        throw new Error(`Hyperliquid: ${validation.error}`);
      }
    }

    if (keys.uniswap.rpcUrl && !validateRpcUrl(keys.uniswap.rpcUrl)) {
      throw new Error('RPC URL inválida');
    }

    try {
      // Guardar Uniswap keys
      if (keys.uniswap.apiKey || keys.uniswap.rpcUrl) {
        const uniswapInput: ApiKeyInput = {
          service_type: 'uniswap',
          api_key: keys.uniswap.apiKey,
          rpc_url: keys.uniswap.rpcUrl,
        };
        const uniswapResult = await apiKeysService.save(uniswapInput);
        
        if (!uniswapResult.success) {
          throw new Error(uniswapResult.error || 'Error al guardar claves de Uniswap');
        }
        
        setUniswapKeys(uniswapResult.data!);
      }

      // Guardar Hyperliquid keys (la private key se encripta en el backend)
      if (keys.hyperliquid.privateKey) {
        const hyperliquidInput: ApiKeyInput = {
          service_type: 'hyperliquid',
          api_secret: keys.hyperliquid.privateKey,
          is_testnet: keys.hyperliquid.testnet,
        };
        const hyperliquidResult = await apiKeysService.save(hyperliquidInput);
        
        if (!hyperliquidResult.success) {
          throw new Error(hyperliquidResult.error || 'Error al guardar clave de Hyperliquid');
        }
        
        setHyperliquidKeys(hyperliquidResult.data!);
      }

      toast.success('API keys guardadas correctamente');
    } catch (error) {
      console.error('Error saving API keys:', error);
      throw error;
    }
  }, []);

  // Eliminar keys
  const clearApiKeys = useCallback(async (service: 'uniswap' | 'hyperliquid' | 'all' = 'all') => {
    try {
      if (service === 'uniswap' || service === 'all') {
        if (uniswapKeys?.id) {
          await apiKeysService.delete(uniswapKeys.id);
        }
        setUniswapKeys(null);
      }
      
      if (service === 'hyperliquid' || service === 'all') {
        if (hyperliquidKeys?.id) {
          await apiKeysService.delete(hyperliquidKeys.id);
        }
        setHyperliquidKeys(null);
      }

      toast.info(service === 'all' ? 'API keys eliminadas' : `API key de ${service} eliminada`);
    } catch {
      console.error('Error clearing API keys');
      throw new Error('Error al eliminar API keys');
    }
  }, [uniswapKeys, hyperliquidKeys]);

  // Testear conexión
  const testConnection = useCallback(async (
    service: 'uniswap' | 'hyperliquid',
    params: TestConnectionParams
  ): Promise<boolean> => {
    try {
      const result = await apiKeysService.testConnection(service, params);
      if (result.success && result.data?.connected) {
        toast.success(`Conexión con ${service} exitosa`);
        return true;
      }
      toast.error(result.error || 'Error de conexión');
      return false;
    } catch {
      toast.error(`Error al conectar con ${service}`);
      return false;
    }
  }, []);

  // Getters para compatibilidad
  const getUniswapApiKey = useCallback((): string | null => {
    return uniswapKeys?.api_key || null;
  }, [uniswapKeys]);

  const getHyperliquidPrivateKey = useCallback((): string | null => {
    // La private key está encriptada en el backend, nunca exponer en frontend
    return null;
  }, []);

  const getUniswapRpcUrl = useCallback((): string | null => {
    return uniswapKeys?.rpc_url || null;
  }, [uniswapKeys]);

  const isTestnet = useCallback((): boolean => {
    return hyperliquidKeys?.is_testnet ?? true;
  }, [hyperliquidKeys]);

  // Estados derivados
  const hasUniswapKeys = Boolean(uniswapKeys?.api_key);
  const hasHyperliquidKeys = Boolean(hyperliquidKeys?.id);
  const isTestnetMode = hyperliquidKeys?.is_testnet ?? true;

  // Combinar para backward compatibility
  const apiKeys: ApiKeys | null = (hasUniswapKeys || hasHyperliquidKeys) ? {
    uniswap: {
      apiKey: uniswapKeys?.api_key || '',
      rpcUrl: uniswapKeys?.rpc_url || '',
    },
    hyperliquid: {
      privateKey: '', // No exponer la private key encriptada
      address: hyperliquidKeys?.derived_address || '',
      testnet: hyperliquidKeys?.is_testnet ?? true,
    },
    lastUpdated: hyperliquidKeys?.updated_at || uniswapKeys?.updated_at || new Date().toISOString(),
  } : null;

  return (
    <ApiContext.Provider
      value={{
        apiKeys,
        isLoading,
        hasUniswapKeys,
        hasHyperliquidKeys,
        isTestnetMode,
        loadApiKeys,
        saveApiKeys,
        clearApiKeys,
        testConnection,
        getUniswapApiKey,
        getHyperliquidPrivateKey,
        getUniswapRpcUrl,
        isTestnet,
      }}
    >
      {children}
    </ApiContext.Provider>
  );
}

/* eslint-disable react-refresh/only-export-components */
export function useApiKeys() {
  const context = useContext(ApiContext);
  if (context === undefined) {
    throw new Error('useApiKeys must be used within an ApiProvider');
  }
  return context;
}

export type { ApiKeyRecord, ApiKeyInput } from '@/services/api';

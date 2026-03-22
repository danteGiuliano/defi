import axios from 'axios';
import type { 
  Strategy, 
  Position, 
  LiquidityPool, 
  TradeExecution, 
  Alert,
  AssetPrice, 
  AccountBalance,
  TradingPair,
  ApiResponse,
  StrategyInput 
} from '@/types';

interface CandleData {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

interface HyperliquidPosition {
  coin: string;
  size: number;
  entryPrice: number;
  leverage: number;
  pnl: number;
  roe: number;
  isLong: boolean;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ========== STRATEGIES ==========

export const strategyApi = {
  getAll: async (): Promise<Strategy[]> => {
    const response = await apiClient.get<ApiResponse<Strategy[]>>('/strategies');
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data || [];
  },

  getById: async (id: string): Promise<Strategy> => {
    const response = await apiClient.get<ApiResponse<Strategy>>(`/strategies/${id}`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  create: async (data: StrategyInput): Promise<Strategy> => {
    const response = await apiClient.post<ApiResponse<Strategy>>('/strategies', data);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  start: async (id: string): Promise<void> => {
    const response = await apiClient.post<ApiResponse<void>>(`/strategies/${id}/start`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
  },

  stop: async (id: string): Promise<void> => {
    const response = await apiClient.post<ApiResponse<void>>(`/strategies/${id}/stop`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
  },

  delete: async (id: string): Promise<void> => {
    const response = await apiClient.delete<ApiResponse<void>>(`/strategies/${id}`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
  },

  // Pools
  addPool: async (strategyId: string, pool: Omit<LiquidityPool, 'id' | 'strategyId' | 'createdAt' | 'feesEarned' | 'impermanentLoss' | 'apr'>): Promise<LiquidityPool> => {
    const response = await apiClient.post<ApiResponse<LiquidityPool>>(`/strategies/${strategyId}/pools`, pool);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  removePool: async (strategyId: string, poolId: string): Promise<void> => {
    const response = await apiClient.post<ApiResponse<void>>(`/strategies/${strategyId}/pools/${poolId}/remove`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
  },

  // Positions
  addPosition: async (strategyId: string, position: Omit<Position, 'id' | 'strategyId' | 'openedAt' | 'isActive'>): Promise<Position> => {
    const response = await apiClient.post<ApiResponse<Position>>(`/strategies/${strategyId}/positions`, position);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  closePosition: async (strategyId: string, positionId: string): Promise<TradeExecution> => {
    const response = await apiClient.post<ApiResponse<TradeExecution>>(`/strategies/${strategyId}/positions/${positionId}/close`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  // Trades & Alerts
  getTrades: async (strategyId: string): Promise<TradeExecution[]> => {
    const response = await apiClient.get<ApiResponse<TradeExecution[]>>(`/strategies/${strategyId}/trades`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data || [];
  },

  getAlerts: async (strategyId: string): Promise<Alert[]> => {
    const response = await apiClient.get<ApiResponse<Alert[]>>(`/strategies/${strategyId}/alerts`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data || [];
  },
};

// ========== MARKET ==========

export const marketApi = {
  getPrices: async (testnet: boolean = false): Promise<Record<string, AssetPrice>> => {
    const response = await apiClient.get<ApiResponse<Record<string, AssetPrice>>>('/market/prices', {
      params: { testnet },
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  refreshPrices: async (testnet: boolean = false): Promise<Record<string, AssetPrice>> => {
    const response = await apiClient.get<ApiResponse<Record<string, AssetPrice>>>('/market/prices/stats', {
      params: { testnet },
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getPricesWithStats: async (testnet: boolean = false): Promise<Record<string, AssetPrice>> => {
    const response = await apiClient.get<ApiResponse<Record<string, AssetPrice>>>('/market/prices/stats', {
      params: { testnet },
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getPriceWithStats: async (symbol: string, testnet: boolean = false): Promise<AssetPrice> => {
    const response = await apiClient.get<ApiResponse<AssetPrice>>(`/market/prices/stats/${symbol}`, {
      params: { testnet },
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getCandles: async (symbol: string, testnet: boolean = false, interval: string = '4h', days: number = 30): Promise<CandleData[]> => {
    const response = await apiClient.get<ApiResponse<CandleData[]>>(`/market/candles/${symbol}`, {
      params: { testnet, interval, days },
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getPrice: async (symbol: string, testnet: boolean = false): Promise<AssetPrice> => {
    const response = await apiClient.get<ApiResponse<AssetPrice>>(`/market/prices/${symbol}`, {
      params: { testnet },
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getPairs: async (): Promise<TradingPair[]> => {
    const response = await apiClient.get<ApiResponse<TradingPair[]>>('/market/pairs');
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data || [];
  },

  getBalance: async (privateKey: string, testnet: boolean = false): Promise<AccountBalance[]> => {
    const response = await apiClient.post<ApiResponse<AccountBalance[]>>('/market/balance', {
      privateKey,
      testnet,
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data || [];
  },

  getPositions: async (privateKey: string, testnet: boolean = false): Promise<HyperliquidPosition[]> => {
    const response = await apiClient.post<ApiResponse<HyperliquidPosition[]>>('/market/positions', {
      privateKey,
      testnet,
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data || [];
  },

  getUniswapBalances: async (privateKey: string, network: string, rpcUrl?: string): Promise<Record<string, string>> => {
    const response = await apiClient.post<ApiResponse<Record<string, string>>>('/market/uniswap/balances', {
      privateKey,
      network,
      rpcUrl,
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data || {};
  },
};

// ========== NETWORKS ==========

export const networkApi = {
  getNetworks: async (): Promise<Record<string, { chainId: number; name: string; isTestnet: boolean }>> => {
    const response = await apiClient.get<ApiResponse<Record<string, { chainId: number; name: string; isTestnet: boolean }>>>('/networks');
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },
};

// ========== API KEYS ==========

export interface ApiKeyRecord {
  id: string;
  service_type: 'uniswap' | 'hyperliquid';
  api_key: string | null;
  rpc_url: string | null;
  is_testnet: boolean;
  derived_address?: string;
  created_at: string;
  updated_at: string;
}

export interface ApiKeyInput {
  service_type: 'uniswap' | 'hyperliquid';
  api_key?: string;
  api_secret?: string;
  rpc_url?: string;
  is_testnet?: boolean;
}

export interface TestParams {
  api_key?: string;
  api_secret?: string;
  rpc_url?: string;
  is_testnet?: boolean;
}

export const apiKeysService = {
  getAll: async (): Promise<ApiResponse<ApiKeyRecord[]>> => {
    const response = await apiClient.get<ApiResponse<ApiKeyRecord[]>>('/keys');
    return response.data;
  },

  getByService: async (service: 'uniswap' | 'hyperliquid'): Promise<ApiResponse<ApiKeyRecord>> => {
    const response = await apiClient.get<ApiResponse<ApiKeyRecord>>(`/keys/${service}`);
    return response.data;
  },

  save: async (data: ApiKeyInput): Promise<ApiResponse<ApiKeyRecord>> => {
    const response = await apiClient.post<ApiResponse<ApiKeyRecord>>('/keys', data);
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete<ApiResponse<void>>(`/keys/${id}`);
    return response.data;
  },

  testConnection: async (service: 'uniswap' | 'hyperliquid', params: TestParams): Promise<ApiResponse<{ connected: boolean }>> => {
    const response = await apiClient.post<ApiResponse<{ connected: boolean }>>(
      `/keys/test/${service}`,
      params
    );
    return response.data;
  },
};

// ========== HYPERLIQUID WALLET ==========

export const hyperliquidApi = {
  connectWallet: async (privateKey: string, network: 'testnet' | 'mainnet' | 'custom'): Promise<{ address: string; network: string; baseUrl: string }> => {
    const response = await apiClient.post<ApiResponse<{ address: string; network: string; baseUrl: string }>>('/hyperliquid/connect', {
      privateKey,
      network,
    });
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getPrices: async (network?: 'testnet' | 'mainnet' | 'custom'): Promise<Record<string, AssetPrice>> => {
    const queryParams = network ? `?network=${network}` : '';
    const response = await apiClient.get<ApiResponse<Record<string, AssetPrice>>>('/hyperliquid/prices' + queryParams);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getPrice: async (symbol: string, network?: 'testnet' | 'mainnet' | 'custom'): Promise<AssetPrice> => {
    const queryParams = network ? `?network=${network}` : '';
    const response = await apiClient.get<ApiResponse<AssetPrice>>(`/hyperliquid/prices/${symbol}${queryParams}`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getBalance: async (address: string, network?: 'testnet' | 'mainnet' | 'custom'): Promise<AccountBalance> => {
    const queryParams = network ? `?network=${network}` : '';
    const response = await apiClient.get<ApiResponse<AccountBalance>>(`/hyperliquid/balance/${address}${queryParams}`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getPositions: async (address: string, network?: 'testnet' | 'mainnet' | 'custom'): Promise<HyperliquidPosition[]> => {
    const queryParams = network ? `?network=${network}` : '';
    const response = await apiClient.get<ApiResponse<HyperliquidPosition[]>>(`/hyperliquid/positions/${address}${queryParams}`);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },

  getPairs: async (network?: 'testnet' | 'mainnet' | 'custom'): Promise<TradingPair[]> => {
    const queryParams = network ? `?network=${network}` : '';
    const response = await apiClient.get<ApiResponse<TradingPair[]>>('/hyperliquid/pairs' + queryParams);
    if (!response.data.success) {
      throw new Error(response.data.error);
    }
    return response.data.data!;
  },
};

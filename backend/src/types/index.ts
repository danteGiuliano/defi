// ← NUEVO: requerido por config/networks.ts
export interface NetworkConfig {
  chainId: number;
  name: string;
  rpcUrl: string;
  isTestnet: boolean;
  uniswapFactory: string;
  uniswapPositionManager: string;
  wethAddress: string;
  usdtAddress: string;
}

export interface WalletConfig {
  address: string;
  privateKey: string;
  network: 'mainnet' | 'testnet';
  isConnected: boolean;
}

export interface ApiCredentials {
  hyperliquid: {
    privateKey: string;
    address: string;
    testnet: boolean;
  };
  uniswap: {
    privateKey: string;
    address: string;
    rpcUrl: string;
  };
}

export interface ApiConfig {
  hyperliquid: {
    testnet: boolean;
  };
  uniswap: {
    rpcUrl: string;
  };
  priceFeed: {
    coingecko: string;
  };
}

export interface TradingPair {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  decimals: number;
  maxLeverage: number;
  isActive: boolean;
}

export interface Position {
  id: string;
  strategyId: string;
  type: 'short' | 'long';
  pair: string;
  size: number;
  entryPrice: number;
  leverage: number;
  margin: number;
  stopLoss?: number;
  stopLossType: 'percent' | 'fixed';
  takeProfit?: number;
  takeProfitType: 'percent' | 'fixed';
  isHedge: boolean;
  isActive: boolean;
  openedAt: Date;
  closedAt?: Date;
  closedPrice?: number;
  pnl?: number;
  pnlPercent?: number;
  hyperliquidOrderId?: string;
}

export interface LiquidityPool {
  id: string;
  strategyId: string;
  pair: string;
  tokenA: string;
  tokenB: string;
  feeTier: number;
  lowerPrice: number;
  upperPrice: number;
  amountA: string;
  amountB: string;
  uniswapPositionId?: string;
  isActive: boolean;
  createdAt: Date;
  feesEarned: number;
  impermanentLoss: number;
  apr: number;
}

export interface Strategy {
  id: string;
  name: string;
  isActive: boolean;
  network: 'mainnet' | 'testnet';
  pools: LiquidityPool[];
  positions: Position[];
  autoReopen: {
    enabled: boolean;
    threshold: number;
    thresholdType: 'percent' | 'fixed';
    maxReopens: number;
  };
  monitoring: {
    checkInterval: number;
    priceDeviationAlert: number;
  };
  createdAt: Date;
  updatedAt: Date;
  stats: StrategyStats;
  simulation?: SimulationConfig;
}

// Configuración del modo simulación
export interface SimulationConfig {
  enabled: boolean;
  initialCapital: number;
  maxDrawdown: number;
  recordAllPrices: boolean;
}

export interface StrategyStats {
  totalInvested: number;
  totalProfit: number;
  totalLoss: number;
  netProfit: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  avgProfit: number;
  avgLoss: number;
  maxDrawdown: number;
  sharpeRatio: number;
  lastUpdated: Date;
}

export interface AssetPrice {
  symbol: string;
  price: number;
  markPrice?: number;
  indexPrice?: number;
  change24h: number;
  change24hValue: number;
  volume24h: number;
  high24h: number;
  low24h: number;
  openInterest?: number;
  fundingRate?: number;
  isTrending?: 'up' | 'down' | 'neutral';
  lastUpdate: Date;
}

export interface AccountBalance {
  asset: string;
  total: number;
  available: number;
  locked: number;
  usdValue: number;
}

export interface TradeExecution {
  id: string;
  strategyId: string;
  positionId: string;
  type: 'open' | 'close' | 'increase' | 'decrease' | 'stop_loss' | 'take_profit' | 'liquidation';
  side: 'buy' | 'sell';
  pair: string;
  size: number;
  price: number;
  leverage: number;
  margin: number;
  fee: number;
  pnl?: number;
  executedAt: Date;
  hyperliquidOrderId?: string;
  txHash?: string;
}

export interface Alert {
  id: string;
  strategyId: string;
  type: 'price_alert' | 'stop_loss' | 'take_profit' | 'liquidation_warning' | 'reopen' | 'error';
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  data?: Record<string, unknown>;
  createdAt: Date;
  read: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ApiKeyRecord {
  id: string;
  service_type: 'uniswap' | 'hyperliquid';
  api_key: string | null;
  api_secret: string | null;
  rpc_url: string | null;
  is_testnet: boolean;
  encrypted_at: string;
  created_at: string;
  updated_at: string;
}

export interface ApiKeyInput {
  id?: string;
  service_type: 'uniswap' | 'hyperliquid';
  api_key?: string;
  api_secret?: string;
  rpc_url?: string;
  is_testnet?: boolean;
  created_at?: string;
  updated_at?: string;
}

export const AVAILABLE_PAIRS: TradingPair[] = [
  { symbol: 'ETH-USD', baseAsset: 'ETH', quoteAsset: 'USD', decimals: 2, maxLeverage: 50, isActive: true },
  { symbol: 'BTC-USD', baseAsset: 'BTC', quoteAsset: 'USD', decimals: 2, maxLeverage: 50, isActive: true },
  { symbol: 'SOL-USD', baseAsset: 'SOL', quoteAsset: 'USD', decimals: 3, maxLeverage: 20, isActive: true },
  { symbol: 'ARB-USD', baseAsset: 'ARB', quoteAsset: 'USD', decimals: 4, maxLeverage: 20, isActive: true },
  { symbol: 'OP-USD', baseAsset: 'OP', quoteAsset: 'USD', decimals: 4, maxLeverage: 20, isActive: true },
  { symbol: 'LINK-USD', baseAsset: 'LINK', quoteAsset: 'USD', decimals: 4, maxLeverage: 20, isActive: true },
  { symbol: 'UNI-USD', baseAsset: 'UNI', quoteAsset: 'USD', decimals: 4, maxLeverage: 15, isActive: true },
  { symbol: 'AAVE-USD', baseAsset: 'AAVE', quoteAsset: 'USD', decimals: 3, maxLeverage: 15, isActive: true },
  { symbol: 'MKR-USD', baseAsset: 'MKR', quoteAsset: 'USD', decimals: 2, maxLeverage: 10, isActive: true },
  { symbol: 'SNX-USD', baseAsset: 'SNX', quoteAsset: 'USD', decimals: 4, maxLeverage: 15, isActive: true },
];

export const FEE_TIERS = [
  { value: 100, label: '0.01%', description: 'Para pares estables' },
  { value: 500, label: '0.05%', description: 'Para pares correlacionados' },
  { value: 3000, label: '0.3%', description: 'Para la mayoría de pares' },
  { value: 10000, label: '1%', description: 'Para pares exóticos' },
];
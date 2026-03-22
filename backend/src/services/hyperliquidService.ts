import axios from 'axios';
import { ethers } from 'ethers';
import { 
  Position, 
  AssetPrice, 
  AccountBalance, 
  TradeExecution, 
  TradingPair,
  AVAILABLE_PAIRS 
} from '../types';

const HYPERLIQUID_MAINNET = 'https://api.hyperliquid.xyz';
const HYPERLIQUID_TESTNET = 'https://api.hyperliquid-testnet.xyz';

interface CandleData {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

interface TickerInfo {
  last?: string;
  open?: string;
  high?: string;
  low?: string;
  hp?: string;
  lp?: string;
  cvl?: string;
  vl?: string;
  volume24h?: string;
  pnl24h?: string;
  change24h?: string;
  spx?: string;
  high24h?: string;
  low24h?: string;
}

interface PositionData {
  position: {
    coin: string;
    szi: string;
    entryPx: string;
    leverage?: { value: string };
    unrealizedPnl?: string;
    roe?: { asap: string };
  };
}

export class HyperliquidService {
  private baseUrl: string;
  private wallet?: ethers.Wallet;
  private address?: string;
  private isTestnet: boolean;

  constructor(isTestnet: boolean = false) {
    this.isTestnet = isTestnet;
    this.baseUrl = isTestnet ? HYPERLIQUID_TESTNET : HYPERLIQUID_MAINNET;
  }

  setWallet(privateKey: string) {
    this.wallet = new ethers.Wallet(privateKey);
    this.address = this.wallet.address;
  }

  getAddress(): string | undefined {
    return this.address;
  }

  // ========== PRICES ==========

  async getAllPrices(): Promise<Record<string, AssetPrice>> {
    try {
      const response = await axios.post(`${this.baseUrl}/info`, {
        type: 'allMids',
      });
      
      const prices: Record<string, AssetPrice> = {};
      const now = new Date();
      
      for (const [symbol, price] of Object.entries(response.data)) {
        const priceNum = parseFloat(price as string);
        prices[symbol] = {
          symbol,
          price: priceNum,
          change24h: 0,
          change24hValue: 0,
          volume24h: 0,
          high24h: priceNum * 1.05,
          low24h: priceNum * 0.95,
          lastUpdate: now,
        };
      }
      
      return prices;
    } catch (error) {
      console.error('Error fetching prices:', error);
      throw error;
    }
  }

  async getPricesWithStats(): Promise<Record<string, AssetPrice>> {
    try {
      const midsResponse = await axios.post(`${this.baseUrl}/info`, {
        type: 'allMids',
      });

      const prices: Record<string, AssetPrice> = {};
      const now = new Date();
      const symbols = Object.keys(midsResponse.data);

      const tickerPromises = symbols.slice(0, 10).map(async (symbol, index) => {
        if (index > 0) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
        try {
          const tickerResponse = await axios.post(`${this.baseUrl}/info`, {
            type: 'ticker',
            coin: symbol,
          }, { timeout: 5000 });
          return { symbol, ticker: tickerResponse.data };
        } catch (err: unknown) {
          if (axios.isAxiosError(err) && err.response?.status === 429) {
            await new Promise(resolve => setTimeout(resolve, 1000));
            try {
              const tickerResponse = await axios.post(`${this.baseUrl}/info`, {
                type: 'ticker',
                coin: symbol,
              }, { timeout: 5000 });
              return { symbol, ticker: tickerResponse.data };
            } catch {
              console.warn(`Failed to fetch ticker for ${symbol} after retry`);
            }
          }
          return { symbol, ticker: null };
        }
      });

      const tickerResults = await Promise.all(tickerPromises);
      const tickerMap: Record<string, TickerInfo> = {};
      for (const result of tickerResults) {
        if (result.ticker) {
          tickerMap[result.symbol] = result.ticker;
        }
      }

      for (const [symbol, price] of Object.entries(midsResponse.data)) {
        const priceNum = parseFloat(price as string);
        const ticker = tickerMap[symbol];
        
        let volume24h = 0;
        let change24h = 0;
        let high24h = priceNum;
        let low24h = priceNum;

        if (ticker) {
          volume24h = parseFloat(ticker.cvl || ticker.vl || ticker.volume24h || '0') || 0;
          
          if (ticker.last && ticker.open) {
            const lastPx = parseFloat(ticker.last);
            const openPx = parseFloat(ticker.open);
            change24h = openPx > 0 ? ((lastPx - openPx) / openPx) * 100 : 0;
          } else if (ticker.pnl24h) {
            change24h = parseFloat(ticker.pnl24h) || 0;
          } else {
            change24h = parseFloat(ticker.change24h || ticker.spx || '0');
          }
          
          high24h = parseFloat(ticker.high || ticker.hp || ticker.high24h || '0');
          if (!high24h || high24h === 0) {
            high24h = change24h !== 0 ? priceNum * (1 + Math.abs(change24h) / 100) : priceNum * 1.02;
          }
          
          low24h = parseFloat(ticker.low || ticker.lp || ticker.low24h || '0');
          if (!low24h || low24h === 0) {
            low24h = change24h !== 0 ? priceNum * (1 - Math.abs(change24h) / 100) : priceNum * 0.98;
          }
        }

        const isTrending: 'up' | 'down' | 'neutral' = change24h > 0.1 ? 'up' : change24h < -0.1 ? 'down' : 'neutral';

        prices[symbol] = {
          symbol,
          price: priceNum,
          change24h: change24h,
          change24hValue: (change24h / 100) * priceNum,
          volume24h: volume24h,
          high24h: high24h,
          low24h: low24h,
          isTrending,
          lastUpdate: now,
        };
      }

      return prices;
    } catch (error) {
      console.error('Error fetching prices with stats:', error);
      throw error;
    }
  }

  private getAssetName(symbol: string): string {
    const normalized = symbol.trim().toUpperCase();
    return ['ETH', 'BTC', 'SOL', 'ARB', 'OP', 'LINK', 'UNI', 'AAVE', 'MKR', 'SNX'].find(
      s => normalized === s || normalized === `${s}-USD`
    ) || (normalized.endsWith('-USD') ? normalized : `${normalized}-USD`);
  }

  async getPrice(symbol: string): Promise<AssetPrice> {
    try {
      const assetName = this.getAssetName(symbol);
      const prices = await this.getPricesWithStats();
      let price = prices[assetName];
      
      if (!price) {
        const fallbackSymbol = symbol.endsWith('-USD') ? symbol : `${symbol}-USD`;
        price = prices[fallbackSymbol];
      }
      
      if (!price) {
        throw new Error(`Precio para ${symbol} no encontrado. Símbolos disponibles: ETH, BTC, SOL, ARB, OP, LINK, UNI`);
      }
      
      return price;
    } catch (error) {
      console.error(`Error fetching price for ${symbol}:`, error);
      throw error;
    }
  }

  async getPriceWithStats(symbol: string): Promise<AssetPrice> {
    try {
      const assetName = this.getAssetName(symbol);
      const prices = await this.getPricesWithStats();
      let price = prices[assetName];
      
      if (!price) {
        const fallbackSymbol = symbol.endsWith('-USD') ? symbol : `${symbol}-USD`;
        price = prices[fallbackSymbol];
      }
      
      if (!price) {
        throw new Error(`Precio para ${symbol} no encontrado. Símbolos disponibles: ETH, BTC, SOL, ARB, OP, LINK, UNI`);
      }
      
      return price;
    } catch (error) {
      console.error(`Error fetching price with stats for ${symbol}:`, error);
      throw error;
    }
  }

  async refreshPrices(): Promise<Record<string, AssetPrice>> {
    return this.getPricesWithStats();
  }

  async getCandles(symbol: string, interval: string = '4h', days: number = 30): Promise<CandleData[]> {
    try {
      const response = await axios.post(`${this.baseUrl}/info`, {
        type: 'candleSnapshot',
        req: {
          coin: symbol,
          interval: interval,
          startTime: Date.now() - days * 24 * 60 * 60 * 1000,
        },
      });

      return response.data;
    } catch (error) {
      console.error(`Error fetching candles for ${symbol}:`, error);
      throw error;
    }
  }

  // ========== ACCOUNT ==========
  
  async getAccountBalance(): Promise<AccountBalance[]> {
    if (!this.address) {
      throw new Error('Wallet no configurada');
    }

    try {
      const response = await axios.post(`${this.baseUrl}/info`, {
        type: 'clearinghouseState',
        user: this.address,
      });

      const balances: AccountBalance[] = [];
      
      // USDC balance
      if (response.data.marginSummary) {
        balances.push({
          asset: 'USDC',
          total: parseFloat(response.data.marginSummary.accountValue) || 0,
          available: parseFloat(response.data.withdrawable) || 0,
          locked: parseFloat(response.data.marginSummary.totalMarginUsed) || 0,
          usdValue: parseFloat(response.data.marginSummary.accountValue) || 0,
        });
      }

      return balances;
    } catch (error) {
      console.error('Error fetching account balance:', error);
      throw error;
    }
  }

  async getPositions(): Promise<PositionData[]> {
    if (!this.address) {
      throw new Error('Wallet no configurada');
    }

    try {
      const response = await axios.post(`${this.baseUrl}/info`, {
        type: 'clearinghouseState',
        user: this.address,
      });

      return response.data.assetPositions || [];
    } catch (error) {
      console.error('Error fetching positions:', error);
      throw error;
    }
  }

  // ========== TRADING ==========
  
  async openPosition(
    coin: string,
    isBuy: boolean,
    size: number,
    leverage: number = 10,
    stopLoss?: number,
    takeProfit?: number
  ): Promise<{ orderId: string; position: Position }> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    try {
      // Update leverage first
      await this.updateLeverage(coin, leverage);

      const currentPrice = await this.getPrice(coin);
      const entryPrice = currentPrice.price;

      const timestamp = Date.now();
      const action = {
        type: 'order',
        orders: [{
          coin,
          is_buy: isBuy,
          sz: size,
          limit_px: entryPrice * (isBuy ? 1.005 : 0.995),
          order_type: 'Limit',
          reduce_only: false,
        }],
        grouping: 'na',
      };

      const signature = await this.signAction(action);

      const response = await axios.post(`${this.baseUrl}/exchange`, {
        action,
        nonce: timestamp,
        signature,
      });

      if (response.data.status !== 'success') {
        throw new Error(response.data.response || 'Error al abrir posición');
      }

      const orderId = response.data.response?.data?.statuses?.[0]?.resting?.oid || 
                      response.data.response?.data?.statuses?.[0]?.filled?.oid || 
                      '0';

      // Place stop loss if provided
      if (stopLoss) {
        await this.placeStopLoss(coin, !isBuy, stopLoss, size);
      }

      // Place take profit if provided
      if (takeProfit) {
        await this.placeTakeProfit(coin, !isBuy, takeProfit, size);
      }

      const position: Position = {
        id: `pos_${Date.now()}`,
        strategyId: '',
        type: isBuy ? 'long' : 'short',
        pair: coin,
        size,
        entryPrice,
        leverage,
        margin: (size * entryPrice) / leverage,
        stopLoss,
        stopLossType: 'fixed',
        takeProfit,
        takeProfitType: 'fixed',
        isHedge: false,
        isActive: true,
        openedAt: new Date(),
        hyperliquidOrderId: orderId,
      };

      return { orderId, position };
    } catch (error) {
      console.error('Error opening position:', error);
      throw error;
    }
  }

  async closePosition(coin: string, size?: number): Promise<TradeExecution> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    try {
      const positions = await this.getPositions();
      const position = positions.find((p) => p.position.coin === coin);

      if (!position) {
        throw new Error(`No hay posición abierta para ${coin}`);
      }

      const closeSize = size || Math.abs(parseFloat(position.position.szi));
      const isBuy = parseFloat(position.position.szi) < 0;

      const currentPrice = await this.getPrice(coin);

      const timestamp = Date.now();
      const action = {
        type: 'order',
        orders: [{
          coin,
          is_buy: isBuy,
          sz: closeSize,
          limit_px: currentPrice.price * (isBuy ? 1.01 : 0.99),
          order_type: 'Market',
          reduce_only: true,
        }],
        grouping: 'na',
      };

      const signature = await this.signAction(action);

      const response = await axios.post(`${this.baseUrl}/exchange`, {
        action,
        nonce: timestamp,
        signature,
      });

      const entryPrice = parseFloat(position.position.entryPx);
      const pnl = isBuy 
        ? (currentPrice.price - entryPrice) * closeSize
        : (entryPrice - currentPrice.price) * closeSize;

      return {
        id: `trade_${Date.now()}`,
        strategyId: '',
        positionId: '',
        type: 'close',
        side: isBuy ? 'buy' : 'sell',
        pair: coin,
        size: closeSize,
        price: currentPrice.price,
        leverage: parseFloat(position.position.leverage?.value || '1'),
        margin: 0,
        fee: 0,
        pnl,
        executedAt: new Date(),
        hyperliquidOrderId: response.data.response?.data?.statuses?.[0]?.filled?.oid,
      };
    } catch (error) {
      console.error('Error closing position:', error);
      throw error;
    }
  }

  async placeStopLoss(
    coin: string, 
    isBuy: boolean, 
    triggerPrice: number, 
    size: number
  ): Promise<void> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    try {
      const timestamp = Date.now();
      const action = {
        type: 'order',
        orders: [{
          coin,
          is_buy: isBuy,
          sz: size,
          limit_px: triggerPrice * (isBuy ? 1.01 : 0.99),
          order_type: 'StopLimit',
          reduce_only: true,
          trigger_px: triggerPrice,
        }],
        grouping: 'na',
      };

      const signature = await this.signAction(action);

      await axios.post(`${this.baseUrl}/exchange`, {
        action,
        nonce: timestamp,
        signature,
      });
    } catch (error) {
      console.error('Error placing stop loss:', error);
      throw error;
    }
  }

  async placeTakeProfit(
    coin: string, 
    isBuy: boolean, 
    triggerPrice: number, 
    size: number
  ): Promise<void> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    try {
      const timestamp = Date.now();
      const action = {
        type: 'order',
        orders: [{
          coin,
          is_buy: isBuy,
          sz: size,
          limit_px: triggerPrice * (isBuy ? 0.99 : 1.01),
          order_type: 'TakeProfitLimit',
          reduce_only: true,
          trigger_px: triggerPrice,
        }],
        grouping: 'na',
      };

      const signature = await this.signAction(action);

      await axios.post(`${this.baseUrl}/exchange`, {
        action,
        nonce: timestamp,
        signature,
      });
    } catch (error) {
      console.error('Error placing take profit:', error);
      throw error;
    }
  }

  async updateLeverage(coin: string, leverage: number): Promise<void> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    try {
      const timestamp = Date.now();
      const action = {
        type: 'updateLeverage',
        coin,
        leverage,
      };

      const signature = await this.signAction(action);

      await axios.post(`${this.baseUrl}/exchange`, {
        action,
        nonce: timestamp,
        signature,
      });
    } catch (error) {
      console.error('Error updating leverage:', error);
      throw error;
    }
  }

  // ========== HELPERS ==========
  
  calculatePositionSize(usdAmount: number, leverage: number, price: number): number {
    const positionValue = usdAmount * leverage;
    return positionValue / price;
  }

  calculateStopLoss(entryPrice: number, stopLossValue: number, isShort: boolean, type: 'percent' | 'fixed'): number {
    if (type === 'fixed') {
      return stopLossValue;
    }
    // Percent
    if (isShort) {
      return entryPrice * (1 + stopLossValue / 100);
    }
    return entryPrice * (1 - stopLossValue / 100);
  }

  calculateTakeProfit(entryPrice: number, takeProfitValue: number, isShort: boolean, type: 'percent' | 'fixed'): number {
    if (type === 'fixed') {
      return takeProfitValue;
    }
    // Percent
    if (isShort) {
      return entryPrice * (1 - takeProfitValue / 100);
    }
    return entryPrice * (1 + takeProfitValue / 100);
  }

  private async signAction(action: Record<string, unknown>): Promise<string> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    const message = JSON.stringify(action);
    const messageHash = ethers.keccak256(ethers.toUtf8Bytes(message));
    const signature = await this.wallet.signMessage(ethers.getBytes(messageHash));
    
    return signature;
  }

  getAvailablePairs(): TradingPair[] {
    return AVAILABLE_PAIRS;
  }
}

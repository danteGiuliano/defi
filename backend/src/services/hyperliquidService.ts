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
      const [midsResponse, summaryResponse] = await Promise.all([
        axios.post(`${this.baseUrl}/info`, { type: 'allMids' }),
        axios.post(`${this.baseUrl}/info`, { type: 'metaAndAssetCtxs' }),
      ]);

      const prices: Record<string, AssetPrice> = {};
      const now = new Date();

      const assetCtxs = summaryResponse.data.assetCtxs || [];

      for (const [symbol, price] of Object.entries(midsResponse.data)) {
        const priceNum = parseFloat(price as string);
        
        const ctx = assetCtxs.find((ctx: any) => ctx.coin.replace('/', '') === symbol);
        
        let volume24h = 0;
        let change24h = 0;
        let high24h = priceNum * 1.05;
        let low24h = priceNum * 0.95;

        if (ctx) {
          volume24h = parseFloat(ctx.volume24H) || 0;
          change24h = (parseFloat(ctx.dayNvi) / (priceNum * parseFloat(ctx.volume24H))) * 100 || 0;
          high24h = priceNum * (1 + Math.abs(change24h) / 100);
          low24h = priceNum * (1 - Math.abs(change24h) / 100);
        }

        prices[symbol] = {
          symbol,
          price: priceNum,
          change24h: change24h,
          change24hValue: (change24h / 100) * priceNum,
          volume24h: volume24h,
          high24h: high24h,
          low24h: low24h,
          lastUpdate: now,
        };
      }

      return prices;
    } catch (error) {
      console.error('Error fetching prices with stats:', error);
      throw error;
    }
  }

  async getPrice(symbol: string): Promise<AssetPrice> {
    try {
      const prices = await this.getPricesWithStats();
      const price = prices[symbol];
      
      if (!price) {
        throw new Error(`Precio para ${symbol} no encontrado`);
      }
      
      return price;
    } catch (error) {
      console.error(`Error fetching price for ${symbol}:`, error);
      throw error;
    }
  }

  async getPriceWithStats(symbol: string): Promise<AssetPrice> {
    try {
      const prices = await this.getPricesWithStats();
      const price = prices[symbol];
      
      if (!price) {
        throw new Error(`Precio para ${symbol} no encontrado`);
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

  async getPositions(): Promise<any[]> {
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

      const signature = await this.signAction(action, timestamp);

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
      const position = positions.find((p: any) => p.position.coin === coin);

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

      const signature = await this.signAction(action, timestamp);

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

      const signature = await this.signAction(action, timestamp);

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

      const signature = await this.signAction(action, timestamp);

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

      const signature = await this.signAction(action, timestamp);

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

  private async signAction(action: any, timestamp: number): Promise<string> {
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

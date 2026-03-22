import { ethers } from 'ethers';
import cron from 'node-cron';
import { UniswapService } from './uniswapService';
import { HyperliquidService } from './hyperliquidService';
import { simulationService, SimulationState } from './simulationService';
import { 
  Strategy, 
  Position, 
  LiquidityPool, 
  TradeExecution, 
  Alert,
  AssetPrice,
  TradingPair 
} from '../types';

interface ActiveStrategy {
  strategy: Strategy;
  uniswapService: UniswapService;
  hyperliquidService: HyperliquidService;
  priceMonitorJob?: cron.ScheduledTask;
  positionMonitorJob?: cron.ScheduledTask;
  isRunning: boolean;
}

export class StrategyService {
  private strategies: Map<string, ActiveStrategy> = new Map();
  private trades: Map<string, TradeExecution[]> = new Map();
  private alerts: Map<string, Alert[]> = new Map();
  private priceCache: Map<string, AssetPrice> = new Map();
  private globalPriceJob?: cron.ScheduledTask;

  constructor() {
    this.startGlobalPriceMonitoring();
  }

  async createStrategy(
    name: string,
    network: 'mainnet' | 'testnet',
    uniswapApiKey: string,
    hyperliquidPrivateKey: string,
    uniswapRpcUrl?: string
  ): Promise<Strategy> {
    const id = ethers.id(Date.now().toString() + Math.random().toString());
    
    const strategy: Strategy = {
      id,
      name,
      isActive: false,
      network,
      pools: [],
      positions: [],
      autoReopen: {
        enabled: true,
        threshold: 2,
        thresholdType: 'percent',
        maxReopens: 5,
      },
      monitoring: {
        checkInterval: 10,
        priceDeviationAlert: 5,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      stats: {
        totalInvested: 0,
        totalProfit: 0,
        totalLoss: 0,
        netProfit: 0,
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        winRate: 0,
        avgProfit: 0,
        avgLoss: 0,
        maxDrawdown: 0,
        sharpeRatio: 0,
        lastUpdated: new Date(),
      },
      simulation: {
        enabled: network === 'testnet', // Por defecto testnet usa simulación
        initialCapital: 10000,
        maxDrawdown: 20,
        recordAllPrices: true,
      },
    };

    const uniswapService = new UniswapService(
      network === 'mainnet' ? 'ethereum' : 'sepolia',
      undefined,
      uniswapRpcUrl,
      uniswapApiKey
    );

    const hyperliquidService = new HyperliquidService(network === 'testnet');
    hyperliquidService.setWallet(hyperliquidPrivateKey);

    const activeStrategy: ActiveStrategy = {
      strategy,
      uniswapService,
      hyperliquidService,
      isRunning: false,
    };

    this.strategies.set(id, activeStrategy);
    return strategy;
  }

  async addPool(
    strategyId: string,
    pool: Omit<LiquidityPool, 'id' | 'strategyId' | 'createdAt' | 'feesEarned' | 'impermanentLoss' | 'apr'>
  ): Promise<LiquidityPool> {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) {
      throw new Error('Estrategia no encontrada');
    }

    const { uniswapService } = activeStrategy;

    // Approve tokens
    const networkConfig = (await import('../config/networks')).NETWORKS[activeStrategy.strategy.network === 'mainnet' ? 'ethereum' : 'sepolia'];
    const npmAddress = networkConfig.uniswapPositionManager;

    await this.approveTokens(uniswapService, pool.tokenA, pool.tokenB, npmAddress);

    // Create pool
    const result = await uniswapService.createLiquidityPool({
      ...pool,
      id: '',
      strategyId,
      createdAt: new Date(),
      feesEarned: 0,
      impermanentLoss: 0,
      apr: 0,
      isActive: true,
    });

    const newPool: LiquidityPool = {
      ...pool,
      id: `pool_${Date.now()}`,
      strategyId,
      uniswapPositionId: result.tokenId,
      createdAt: new Date(),
      feesEarned: 0,
      impermanentLoss: 0,
      apr: 0,
      isActive: true,
    };

    activeStrategy.strategy.pools.push(newPool);
    this.updateStrategyStats(strategyId);

    return newPool;
  }

  async addPosition(
    strategyId: string,
    position: Omit<Position, 'id' | 'strategyId' | 'openedAt' | 'isActive'>
  ): Promise<Position> {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) {
      throw new Error('Estrategia no encontrada');
    }

    const { hyperliquidService } = activeStrategy;

    const result = await hyperliquidService.openPosition(
      position.pair,
      position.type === 'long',
      position.size,
      position.leverage,
      position.stopLoss,
      position.takeProfit
    );

    const newPosition: Position = {
      ...position,
      id: `pos_${Date.now()}`,
      strategyId,
      openedAt: new Date(),
      isActive: true,
      hyperliquidOrderId: result.orderId,
    };

    activeStrategy.strategy.positions.push(newPosition);
    
    // Record trade
    this.addTrade(strategyId, {
      id: `trade_${Date.now()}`,
      strategyId,
      positionId: newPosition.id,
      type: 'open',
      side: position.type === 'long' ? 'buy' : 'sell',
      pair: position.pair,
      size: position.size,
      price: position.entryPrice,
      leverage: position.leverage,
      margin: position.margin,
      fee: 0,
      executedAt: new Date(),
      hyperliquidOrderId: result.orderId,
    });

    this.updateStrategyStats(strategyId);

    return newPosition;
  }

  async startStrategy(strategyId: string): Promise<void> {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) {
      throw new Error('Estrategia no encontrada');
    }

    if (activeStrategy.isRunning) {
      throw new Error('La estrategia ya está en ejecución');
    }

    activeStrategy.isRunning = true;
    activeStrategy.strategy.isActive = true;
    activeStrategy.strategy.updatedAt = new Date();

    // Start monitoring
    this.startPositionMonitoring(strategyId);

    this.addAlert(strategyId, {
      id: `alert_${Date.now()}`,
      strategyId,
      type: 'price_alert',
      message: 'Estrategia iniciada exitosamente',
      severity: 'success',
      createdAt: new Date(),
      read: false,
    });
  }

  async stopStrategy(strategyId: string): Promise<void> {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) {
      throw new Error('Estrategia no encontrada');
    }

    if (activeStrategy.priceMonitorJob) {
      activeStrategy.priceMonitorJob.stop();
    }
    if (activeStrategy.positionMonitorJob) {
      activeStrategy.positionMonitorJob.stop();
    }

    activeStrategy.isRunning = false;
    activeStrategy.strategy.isActive = false;
    activeStrategy.strategy.updatedAt = new Date();
  }

  async closePosition(strategyId: string, positionId: string): Promise<TradeExecution> {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) {
      throw new Error('Estrategia no encontrada');
    }

    const position = activeStrategy.strategy.positions.find(p => p.id === positionId);
    if (!position) {
      throw new Error('Posición no encontrada');
    }

    const { hyperliquidService } = activeStrategy;
    const trade = await hyperliquidService.closePosition(position.pair, position.size);

    position.isActive = false;
    position.closedAt = new Date();
    position.closedPrice = trade.price;
    position.pnl = trade.pnl;
    position.pnlPercent = ((trade.pnl || 0) / position.margin) * 100;

    this.addTrade(strategyId, trade);
    this.updateStrategyStats(strategyId);

    return trade;
  }

  async removePool(strategyId: string, poolId: string): Promise<void> {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) {
      throw new Error('Estrategia no encontrada');
    }

    const pool = activeStrategy.strategy.pools.find(p => p.id === poolId);
    if (!pool || !pool.uniswapPositionId) {
      throw new Error('Pool no encontrada');
    }

    const { uniswapService } = activeStrategy;
    await uniswapService.removeLiquidity(pool.uniswapPositionId);

    pool.isActive = false;
    this.updateStrategyStats(strategyId);
  }

  // ========== MONITORING ==========

  private startGlobalPriceMonitoring(): void {
    this.globalPriceJob = cron.schedule('*/5 * * * * *', async () => {
      for (const [strategyId, activeStrategy] of this.strategies) {
        if (!activeStrategy.isRunning) continue;

        try {
          const prices = await activeStrategy.hyperliquidService.getAllPrices();
          
          for (const [symbol, price] of Object.entries(prices)) {
            this.priceCache.set(symbol, price);
          }

          // Check positions for stop loss / take profit
          await this.checkPositions(strategyId);

          // Check auto-reopen
          await this.checkAutoReopen(strategyId);

        } catch (error) {
          console.error(`Error monitoring strategy ${strategyId}:`, error);
        }
      }
    });
  }

  private startPositionMonitoring(strategyId: string): void {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) return;

    activeStrategy.positionMonitorJob = cron.schedule('*/10 * * * * *', async () => {
      await this.checkPositions(strategyId);
    });
  }

  private async checkPositions(strategyId: string): Promise<void> {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) return;

    const { hyperliquidService, strategy } = activeStrategy;

    for (const position of strategy.positions) {
      if (!position.isActive) continue;

      const currentPrice = this.priceCache.get(position.pair);
      if (!currentPrice) continue;

      const currentPriceNum = currentPrice.price;

      // Check stop loss
      if (position.stopLoss) {
        const stopLossPrice = position.stopLossType === 'fixed' 
          ? position.stopLoss 
          : position.entryPrice * (1 + position.stopLoss / 100);

        const shouldStopLoss = position.type === 'short' 
          ? currentPriceNum >= stopLossPrice 
          : currentPriceNum <= stopLossPrice;

        if (shouldStopLoss) {
          await this.closePosition(strategyId, position.id);
          
          this.addAlert(strategyId, {
            id: `alert_${Date.now()}`,
            strategyId,
            type: 'stop_loss',
            message: `Stop Loss ejecutado para ${position.pair} a $${currentPriceNum}`,
            severity: 'warning',
            data: { position, closePrice: currentPriceNum },
            createdAt: new Date(),
            read: false,
          });
        }
      }

      // Check take profit
      if (position.takeProfit) {
        const takeProfitPrice = position.takeProfitType === 'fixed'
          ? position.takeProfit
          : position.entryPrice * (1 - position.takeProfit / 100);

        const shouldTakeProfit = position.type === 'short'
          ? currentPriceNum <= takeProfitPrice
          : currentPriceNum >= takeProfitPrice;

        if (shouldTakeProfit) {
          await this.closePosition(strategyId, position.id);
          
          this.addAlert(strategyId, {
            id: `alert_${Date.now()}`,
            strategyId,
            type: 'take_profit',
            message: `Take Profit ejecutado para ${position.pair} a $${currentPriceNum}`,
            severity: 'success',
            data: { position, closePrice: currentPriceNum },
            createdAt: new Date(),
            read: false,
          });
        }
      }

      // Update PnL
      const pnl = position.type === 'short'
        ? (position.entryPrice - currentPriceNum) * position.size * position.leverage
        : (currentPriceNum - position.entryPrice) * position.size * position.leverage;

      position.pnl = pnl;
      position.pnlPercent = (pnl / position.margin) * 100;
    }
  }

  private async checkAutoReopen(strategyId: string): Promise<void> {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy || !activeStrategy.strategy.autoReopen.enabled) return;

    const { strategy, hyperliquidService } = activeStrategy;
    const { threshold, thresholdType, maxReopens } = strategy.autoReopen;

    // Find closed short positions that could be reopened
    const closedShorts = strategy.positions.filter(
      p => !p.isActive && p.type === 'short' && p.closedPrice
    );

    for (const position of closedShorts) {
      const currentPrice = this.priceCache.get(position.pair);
      if (!currentPrice) continue;

      const currentPriceNum = currentPrice.price;
      const reopenThreshold = thresholdType === 'fixed'
        ? threshold
        : position.closedPrice! * (threshold / 100);

      const shouldReopen = currentPriceNum <= position.closedPrice! - reopenThreshold;

      if (shouldReopen) {
        // Check max reopens
        const reopenCount = strategy.positions.filter(
          p => p.pair === position.pair && p.type === 'short'
        ).length - 1;

        if (reopenCount >= maxReopens) continue;

        // Reopen position
        await this.addPosition(strategyId, {
          type: 'short',
          pair: position.pair,
          size: position.size,
          entryPrice: currentPriceNum,
          leverage: position.leverage,
          margin: position.margin,
          stopLoss: position.stopLoss,
          stopLossType: position.stopLossType,
          takeProfit: position.takeProfit,
          takeProfitType: position.takeProfitType,
          isHedge: position.isHedge,
        });

        this.addAlert(strategyId, {
          id: `alert_${Date.now()}`,
          strategyId,
          type: 'reopen',
          message: `Short reabierto para ${position.pair} a $${currentPriceNum}`,
          severity: 'info',
          createdAt: new Date(),
          read: false,
        });
      }
    }
  }

  // ========== HELPERS ==========

  private async approveTokens(
    uniswapService: UniswapService,
    tokenA: string,
    tokenB: string,
    spender: string
  ): Promise<void> {
    const address = uniswapService.getAddress();
    if (!address) return;

    const [allowanceA, allowanceB] = await Promise.all([
      uniswapService.checkAllowance(tokenA, address, spender),
      uniswapService.checkAllowance(tokenB, address, spender),
    ]);

    if (ethers.getBigInt(allowanceA) === 0n) {
      await uniswapService.approveTokens(tokenA, spender, ethers.MaxUint256.toString());
    }

    if (ethers.getBigInt(allowanceB) === 0n) {
      await uniswapService.approveTokens(tokenB, spender, ethers.MaxUint256.toString());
    }
  }

  private updateStrategyStats(strategyId: string): void {
    const activeStrategy = this.strategies.get(strategyId);
    if (!activeStrategy) return;

    const { strategy } = activeStrategy;
    const trades = this.trades.get(strategyId) || [];

    let totalProfit = 0;
    let totalLoss = 0;
    let winningTrades = 0;
    let losingTrades = 0;

    for (const trade of trades) {
      if (trade.pnl && trade.pnl > 0) {
        totalProfit += trade.pnl;
        winningTrades++;
      } else if (trade.pnl && trade.pnl < 0) {
        totalLoss += Math.abs(trade.pnl);
        losingTrades++;
      }
    }

    const totalTrades = winningTrades + losingTrades;

    strategy.stats = {
      totalInvested: strategy.pools.reduce((acc, p) => 
        acc + parseFloat(p.amountA) + parseFloat(p.amountB), 0),
      totalProfit,
      totalLoss,
      netProfit: totalProfit - totalLoss,
      totalTrades,
      winningTrades,
      losingTrades,
      winRate: totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0,
      avgProfit: winningTrades > 0 ? totalProfit / winningTrades : 0,
      avgLoss: losingTrades > 0 ? totalLoss / losingTrades : 0,
      maxDrawdown: 0,
      sharpeRatio: 0,
      lastUpdated: new Date(),
    };
  }

  private addTrade(strategyId: string, trade: TradeExecution): void {
    const trades = this.trades.get(strategyId) || [];
    trades.push(trade);
    this.trades.set(strategyId, trades);
  }

  private addAlert(strategyId: string, alert: Alert): void {
    const alerts = this.alerts.get(strategyId) || [];
    alerts.push(alert);
    this.alerts.set(strategyId, alerts);
  }

  // ========== GETTERS ==========

  getStrategy(strategyId: string): Strategy | undefined {
    return this.strategies.get(strategyId)?.strategy;
  }

  getAllStrategies(): Strategy[] {
    return Array.from(this.strategies.values()).map(s => s.strategy);
  }

  getTrades(strategyId: string): TradeExecution[] {
    return this.trades.get(strategyId) || [];
  }

  getAlerts(strategyId: string): Alert[] {
    return this.alerts.get(strategyId) || [];
  }

  getPrices(): Record<string, AssetPrice> {
    return Object.fromEntries(this.priceCache);
  }

  getAvailablePairs(): TradingPair[] {
    return (new HyperliquidService(false)).getAvailablePairs();
  }

  // ========== SIMULATION ==========

  getSimulation(strategyId: string): SimulationState | null {
    return simulationService.getSimulation(strategyId);
  }

  startSimulation(strategyId: string): SimulationState {
    return simulationService.createSimulation(strategyId);
  }

  stopSimulation(strategyId: string): void {
    simulationService.stopSimulation(strategyId);
  }

  deleteSimulation(strategyId: string): void {
    simulationService.deleteSimulation(strategyId);
  }
}

import { AssetPrice, Position, LiquidityPool } from '../types';

export interface SimulatedTrade {
  id: string;
  type: 'open' | 'close' | 'stop_loss' | 'take_profit' | 'hedge_open' | 'hedge_close';
  pair: string;
  side: 'buy' | 'sell';
  size: number;
  price: number;
  simulatedAt: Date;
  fees: number;
  pnl?: number;
  pnlPercent?: number;
  realized: boolean;
}

export interface SimulationStats {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalPnl: number;
  totalFees: number;
  avgPnlPerTrade: number;
  maxDrawdown: number;
  sharpeRatio: number;
}

export interface SimulationState {
  strategyId: string;
  isRunning: boolean;
  startTime: Date;
  pools: LiquidityPool[];
  positions: Position[];
  trades: SimulatedTrade[];
  stats: SimulationStats;
  priceHistory: Record<string, AssetPrice[]>;
}

export class SimulationService {
  private simulations: Map<string, SimulationState> = new Map();
  
  private readonly FEE_RATE = 0.0004; // 0.04% por trade
  private readonly fundingRatePerHour = 0.0001; // ~0.024% diario aproximado

  createSimulation(strategyId: string): SimulationState {
    const state: SimulationState = {
      strategyId,
      isRunning: true,
      startTime: new Date(),
      pools: [],
      positions: [],
      trades: [],
      stats: {
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        winRate: 0,
        totalPnl: 0,
        totalFees: 0,
        avgPnlPerTrade: 0,
        maxDrawdown: 0,
        sharpeRatio: 0,
      },
      priceHistory: {},
    };
    this.simulations.set(strategyId, state);
    return state;
  }

  getSimulation(strategyId: string): SimulationState | null {
    return this.simulations.get(strategyId) || null;
  }

  stopSimulation(strategyId: string): void {
    const sim = this.simulations.get(strategyId);
    if (sim) {
      sim.isRunning = false;
    }
  }

  // Simular apertura de posición short de cobertura
  simulateOpenPosition(
    strategyId: string,
    pair: string,
    size: number,
    leverage: number,
    entryPrice: number,
    stopLoss?: number,
    takeProfit?: number
  ): SimulatedTrade {
    const sim = this.simulations.get(strategyId);
    if (!sim) throw new Error('Simulación no encontrada');

    const fee = size * entryPrice * this.FEE_RATE;
    const position: Position = {
      id: `sim_pos_${Date.now()}`,
      strategyId,
      type: 'short',
      pair,
      size,
      entryPrice,
      leverage,
      margin: (size * entryPrice) / leverage,
      stopLoss,
      stopLossType: 'fixed',
      takeProfit,
      takeProfitType: 'fixed',
      isHedge: true,
      isActive: true,
      openedAt: new Date(),
    };

    sim.positions.push(position);
    
    const trade: SimulatedTrade = {
      id: `sim_trade_${Date.now()}`,
      type: 'hedge_open',
      pair,
      side: 'sell',
      size,
      price: entryPrice,
      simulatedAt: new Date(),
      fees: fee,
      realized: false,
    };

    sim.trades.push(trade);
    this.updateStats(sim);
    
    return trade;
  }

  // Simular cierre de posición
  simulateClosePosition(
    strategyId: string,
    positionId: string,
    exitPrice: number
  ): SimulatedTrade {
    const sim = this.simulations.get(strategyId);
    if (!sim) throw new Error('Simulación no encontrada');

    const position = sim.positions.find(p => p.id === positionId);
    if (!position) throw new Error('Posición no encontrada');

    const fee = position.size * exitPrice * this.FEE_RATE;
    const pnl = position.type === 'short'
      ? (position.entryPrice - exitPrice) * position.size * position.leverage
      : (exitPrice - position.entryPrice) * position.size * position.leverage;

    const netPnl = pnl - fee;

    position.isActive = false;
    position.closedAt = new Date();
    position.closedPrice = exitPrice;
    position.pnl = netPnl;
    position.pnlPercent = (netPnl / position.margin) * 100;

    const trade: SimulatedTrade = {
      id: `sim_trade_${Date.now()}`,
      type: 'close',
      pair: position.pair,
      side: position.type === 'short' ? 'buy' : 'sell',
      size: position.size,
      price: exitPrice,
      simulatedAt: new Date(),
      fees: fee,
      pnl: netPnl,
      pnlPercent: position.pnlPercent,
      realized: true,
    };

    sim.trades.push(trade);
    this.updateStats(sim);
    
    return trade;
  }

  // Actualizar estado con nuevo precio
  updatePrice(strategyId: string, prices: Record<string, AssetPrice>): void {
    const sim = this.simulations.get(strategyId);
    if (!sim) return;

    // Registrar historial de precios
    for (const [symbol, price] of Object.entries(prices)) {
      if (!sim.priceHistory[symbol]) {
        sim.priceHistory[symbol] = [];
      }
      sim.priceHistory[symbol].push(price);
      
      // Mantener solo últimos 1000 precios
      if (sim.priceHistory[symbol].length > 1000) {
        sim.priceHistory[symbol] = sim.priceHistory[symbol].slice(-1000);
      }
    }

    // Verificar stop loss y take profit
    for (const position of sim.positions) {
      if (!position.isActive) continue;
      
      const price = prices[position.pair];
      if (!price) continue;

      const currentPrice = price.price;

      // Check stop loss
      if (position.stopLoss) {
        const slHit = position.type === 'short' 
          ? currentPrice >= position.stopLoss 
          : currentPrice <= position.stopLoss;
        
        if (slHit) {
          this.simulateClosePosition(strategyId, position.id, position.stopLoss);
          continue;
        }
      }

      // Check take profit
      if (position.takeProfit) {
        const tpHit = position.type === 'short'
          ? currentPrice <= position.takeProfit
          : currentPrice >= position.takeProfit;
        
        if (tpHit) {
          this.simulateClosePosition(strategyId, position.id, position.takeProfit);
        }
      }

      // Actualizar PnL no realizado
      const unrealizedPnl = position.type === 'short'
        ? (position.entryPrice - currentPrice) * position.size * position.leverage
        : (currentPrice - position.entryPrice) * position.size * position.leverage;
      
      position.pnl = unrealizedPnl;
      position.pnlPercent = (unrealizedPnl / position.margin) * 100;
    }
  }

  // Simular IL (Impermanent Loss) para pools
  calculateImpermanentLoss(
    pool: LiquidityPool,
    currentPriceRatio: number
  ): number {
    const sqrtCurrent = Math.sqrt(currentPriceRatio);
    
    const il = 2 * sqrtCurrent / (1 + currentPriceRatio) - 1;
    return il * 100; // Porcentaje
  }

  // Generar reporte de simulación
  generateSimulationReport(strategyId: string): {
    summary: SimulationStats;
    trades: SimulatedTrade[];
    positions: Position[];
    duration: string;
    returnPercent: number;
  } | null {
    const sim = this.simulations.get(strategyId);
    if (!sim) return null;

    const duration = new Date().getTime() - sim.startTime.getTime();
    const hours = Math.floor(duration / (1000 * 60 * 60));
    
    // Calcular retorno porcentual basado en fees pagadas vs PnL
    const totalFees = sim.trades.reduce((acc, t) => acc + t.fees, 0);
    const returnPercent = totalFees > 0 ? (sim.stats.totalPnl / totalFees) * 100 : 0;

    return {
      summary: sim.stats,
      trades: sim.trades,
      positions: sim.positions,
      duration: `${hours}h`,
      returnPercent,
    };
  }

  private updateStats(sim: SimulationState): void {
    const realizedTrades = sim.trades.filter(t => t.realized);
    
    const winningTrades = realizedTrades.filter(t => (t.pnl || 0) > 0);
    const losingTrades = realizedTrades.filter(t => (t.pnl || 0) < 0);
    const totalPnl = realizedTrades.reduce((acc, t) => acc + (t.pnl || 0), 0);
    const totalFees = realizedTrades.reduce((acc, t) => acc + t.fees, 0);

    sim.stats = {
      totalTrades: realizedTrades.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate: realizedTrades.length > 0 
        ? (winningTrades.length / realizedTrades.length) * 100 
        : 0,
      totalPnl,
      totalFees,
      avgPnlPerTrade: realizedTrades.length > 0 ? totalPnl / realizedTrades.length : 0,
      maxDrawdown: this.calculateMaxDrawdown(realizedTrades),
      sharpeRatio: this.calculateSharpeRatio(realizedTrades),
    };
  }

  private calculateMaxDrawdown(trades: SimulatedTrade[]): number {
    let peak = 0;
    let maxDrawdown = 0;
    let runningPnl = 0;

    for (const trade of trades) {
      runningPnl += trade.pnl || 0;
      if (runningPnl > peak) peak = runningPnl;
      const drawdown = peak > 0 ? (peak - runningPnl) / peak : 0;
      if (drawdown > maxDrawdown) maxDrawdown = drawdown;
    }

    return maxDrawdown * 100;
  }

  private calculateSharpeRatio(trades: SimulatedTrade[]): number {
    if (trades.length < 2) return 0;
    
    const returns = trades.map(t => t.pnl || 0);
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((acc, r) => acc + Math.pow(r - avgReturn, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    
    return stdDev > 0 ? avgReturn / stdDev : 0;
  }

  deleteSimulation(strategyId: string): void {
    this.simulations.delete(strategyId);
  }
}

export const simulationService = new SimulationService();

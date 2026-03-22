import { Router, Request, Response } from 'express';
import { StrategyService } from '../services/strategyService';

const router = Router();
const strategyService = new StrategyService();

// Get all strategies
router.get('/', (req: Request, res: Response) => {
  try {
    const strategies = strategyService.getAllStrategies();
    res.json({ success: true, data: strategies });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Get strategy by ID
router.get('/:id', (req: Request, res: Response) => {
  try {
    const strategy = strategyService.getStrategy(req.params.id);
    if (!strategy) {
      return res.status(404).json({ success: false, error: 'Estrategia no encontrada' });
    }
    res.json({ success: true, data: strategy });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Get trades for strategy
router.get('/:id/trades', (req: Request, res: Response) => {
  try {
    const trades = strategyService.getTrades(req.params.id);
    res.json({ success: true, data: trades });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Get alerts for strategy
router.get('/:id/alerts', (req: Request, res: Response) => {
  try {
    const alerts = strategyService.getAlerts(req.params.id);
    res.json({ success: true, data: alerts });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Create new strategy
router.post('/', async (req: Request, res: Response) => {
  try {
    const { 
      name, 
      network, 
      uniswapApiKey, 
      hyperliquidPrivateKey,
      uniswapRpcUrl 
    } = req.body;

    if (!uniswapApiKey || !hyperliquidPrivateKey) {
      return res.status(400).json({
        success: false,
        error: 'La API Key de Uniswap y Private Key de Hyperliquid son requeridas',
      });
    }

    const strategy = await strategyService.createStrategy(
      name,
      network,
      uniswapApiKey,
      hyperliquidPrivateKey,
      uniswapRpcUrl
    );

    res.json({ success: true, data: strategy });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Add pool to strategy
router.post('/:id/pools', async (req: Request, res: Response) => {
  try {
    const { 
      pair,
      tokenA, 
      tokenB, 
      feeTier, 
      lowerPrice, 
      upperPrice, 
      amountA, 
      amountB 
    } = req.body;

    const pool = await strategyService.addPool(req.params.id, {
      pair,
      tokenA,
      tokenB,
      feeTier,
      lowerPrice,
      upperPrice,
      amountA,
      amountB,
      isActive:true
    });

    res.json({ success: true, data: pool });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Add position to strategy
router.post('/:id/positions', async (req: Request, res: Response) => {
  try {
    const {
      type,
      pair,
      size,
      entryPrice,
      leverage,
      margin,
      stopLoss,
      stopLossType,
      takeProfit,
      takeProfitType,
      isHedge,
    } = req.body;

    const position = await strategyService.addPosition(req.params.id, {
      type,
      pair,
      size,
      entryPrice,
      leverage,
      margin,
      stopLoss,
      stopLossType,
      takeProfit,
      takeProfitType,
      isHedge,
    });

    res.json({ success: true, data: position });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Start strategy
router.post('/:id/start', async (req: Request, res: Response) => {
  try {
    await strategyService.startStrategy(req.params.id);
    res.json({ success: true, message: 'Estrategia iniciada exitosamente' });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Stop strategy
router.post('/:id/stop', async (req: Request, res: Response) => {
  try {
    await strategyService.stopStrategy(req.params.id);
    res.json({ success: true, message: 'Estrategia detenida exitosamente' });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Close position
router.post('/:id/positions/:positionId/close', async (req: Request, res: Response) => {
  try {
    const trade = await strategyService.closePosition(req.params.id, req.params.positionId);
    res.json({ success: true, data: trade });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Remove pool
router.post('/:id/pools/:poolId/remove', async (req: Request, res: Response) => {
  try {
    await strategyService.removePool(req.params.id, req.params.poolId);
    res.json({ success: true, message: 'Pool removido exitosamente' });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Delete strategy
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    // Implementation needed
    res.json({ success: true, message: 'Estrategia eliminada exitosamente' });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

export default router;

import { Router, Request, Response } from 'express';
import axios from 'axios';
import { HyperliquidService } from '../services/hyperliquidService';
import { StrategyService } from '../services/strategyService';

const router = Router();

router.get('/all', async (req: Request, res: Response) => {
  try {
    const hyperliquidService = new HyperliquidService(false);
    const prices = await hyperliquidService.getPricesWithStats();
    
    res.json({
      success: true,
      data: prices,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

router.get('/hyperliquid', async (req: Request, res: Response) => {
  try {
    const { testnet } = req.query;
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    const prices = await hyperliquidService.getAllPrices();
    
    res.json({
      success: true,
      data: prices,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

router.get('/hyperliquid/:coin', async (req: Request, res: Response) => {
  try {
    const { coin } = req.params;
    const { testnet } = req.query;
    
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    const allPrices = await hyperliquidService.getAllPrices();
    const price = allPrices[coin.toUpperCase()];
    
    if (!price) {
      return res.status(404).json({
        success: false,
        error: `Precio para ${coin} no encontrado`,
      });
    }
    
    res.json({
      success: true,
      data: price,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

router.get('/coingecko/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const response = await axios.get(
      `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`
    );
    
    res.json({
      success: true,
      data: response.data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

router.get('/market-data', async (req: Request, res: Response) => {
  try {
    const hyperliquidService = new HyperliquidService(false);
    const prices = await hyperliquidService.getPricesWithStats();
    
    const marketData = Object.entries(prices).map(([symbol, price]) => ({
      symbol,
      price: price.price,
      change24h: price.change24h,
      volume24h: price.volume24h,
    }));
    
    res.json({
      success: true,
      data: marketData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

export default router;

import { Router, Request, Response } from 'express';
import { HyperliquidService } from '../services/hyperliquidService';
import { StrategyService } from '../services/strategyService';
import { UniswapService } from '../services/uniswapService';

const router = Router();
const strategyService = new StrategyService();

// Get all prices
router.get('/prices', async (req: Request, res: Response) => {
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

// Refresh prices
router.post('/prices/refresh', async (req: Request, res: Response) => {
  try {
    const { testnet } = req.body;
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    const prices = await hyperliquidService.refreshPrices();
    
    res.json({
      success: true,
      data: prices,
      message: 'Precios actualizados exitosamente',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Get price for specific symbol
router.get('/prices/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { testnet } = req.query;
    
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    const price = await hyperliquidService.getPrice(symbol);
    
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

// Get prices with stats
router.get('/prices/stats', async (req: Request, res: Response) => {
  try {
    const { testnet } = req.query;
    const hyperliquidService = new HyperliquidService(testnet === 'true');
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

// Get price with stats for specific symbol
router.get('/prices/stats/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { testnet } = req.query;
    
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    const price = await hyperliquidService.getPriceWithStats(symbol);
    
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

// Get candles data
router.get('/candles/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { testnet, interval, days } = req.query;
    
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    const candles = await hyperliquidService.getCandles(
      symbol,
      interval as string || '4h',
      parseInt(days as string) || 30
    );
    
    res.json({
      success: true,
      data: candles,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Refresh prices
router.post('/prices/refresh', async (req: Request, res: Response) => {
  try {
    const { testnet } = req.body;
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    const prices = await hyperliquidService.refreshPrices();
    
    res.json({
      success: true,
      data: prices,
      message: 'Precios actualizados exitosamente',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Get price for specific symbol
router.get('/prices/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { testnet } = req.query;
    
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    const price = await hyperliquidService.getPrice(symbol);
    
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

// Get available trading pairs
router.get('/pairs', async (req: Request, res: Response) => {
  try {
    const pairs = strategyService.getAvailablePairs();
    
    res.json({
      success: true,
      data: pairs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Get account balance
router.post('/balance', async (req: Request, res: Response) => {
  try {
    const { privateKey, testnet } = req.body;
    
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    hyperliquidService.setWallet(privateKey);
    
    const balances = await hyperliquidService.getAccountBalance();
    
    res.json({
      success: true,
      data: balances,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Get open positions
router.post('/positions', async (req: Request, res: Response) => {
  try {
    const { privateKey, testnet } = req.body;
    
    const hyperliquidService = new HyperliquidService(testnet === 'true');
    hyperliquidService.setWallet(privateKey);
    
    const positions = await hyperliquidService.getPositions();
    
    res.json({
      success: true,
      data: positions,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// Get Uniswap token balances
router.post('/uniswap/balances', async (req: Request, res: Response) => {
  try {
    const { privateKey, network, rpcUrl } = req.body;
    
    const uniswapService = new UniswapService(network, privateKey, rpcUrl);
    const address = uniswapService.getAddress();
    
    if (!address) {
      return res.status(400).json({
        success: false,
        error: 'No se pudo obtener la dirección de la wallet',
      });
    }

    const ethBalance = await uniswapService.getEthBalance(address);
    
    const tokens = uniswapService.getAvailableTokens();
    const tokenBalances: Record<string, string> = {};
    
    for (const token of tokens) {
      try {
        const tokenAddress = uniswapService.getTokenAddress(token);
        if (tokenAddress) {
          const balance = await uniswapService.getTokenBalance(tokenAddress, address);
          tokenBalances[token] = balance;
        }
      } catch (e) {
        // Token might not be in wallet
      }
    }
    
    res.json({
      success: true,
      data: {
        ETH: ethBalance,
        ...tokenBalances,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

export default router;

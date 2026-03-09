import { Router, Request, Response } from 'express';
import { ApiConfig } from '../types';

const router = Router();

const defaultConfig: ApiConfig = {
  hyperliquid: {
    testnet: true,
  },
  uniswap: {
    rpcUrl: '',
  },
  priceFeed: {
    coingecko: 'https://api.coingecko.com/api/v3',
  },
};

let currentConfig: ApiConfig = { ...defaultConfig };

router.get('/', (req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      data: currentConfig,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

router.post('/', (req: Request, res: Response) => {
  try {
    const { hyperliquid, uniswap, priceFeed } = req.body;
    
    currentConfig = {
      hyperliquid: {
        ...currentConfig.hyperliquid,
        ...hyperliquid,
      },
      uniswap: {
        ...currentConfig.uniswap,
        ...uniswap,
      },
      priceFeed: {
        ...currentConfig.priceFeed,
        ...priceFeed,
      },
    };

    res.json({
      success: true,
      data: currentConfig,
      message: 'Configuración actualizada exitosamente',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

router.post('/test/hyperliquid', async (req: Request, res: Response) => {
  try {
    const { apiKey, apiSecret, testnet } = req.body;
    
    const HyperliquidService = (await import('../services/hyperliquidService')).HyperliquidService;
    const hyperliquidService = new HyperliquidService(testnet);
    
    if (apiSecret) {
      hyperliquidService.setWallet(apiSecret);
    }
    
    const mids = await hyperliquidService.getPricesWithStats();
    
    res.json({
      success: true,
      data: {
        connected: true,
        prices: mids,
      },
      message: 'Conexión con Hyperliquid exitosa',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error al conectar con Hyperliquid',
    });
  }
});

router.post('/test/uniswap', async (req: Request, res: Response) => {
  try {
    const { rpcUrl, privateKey, network } = req.body;
    
    const UniswapService = (await import('../services/uniswapService')).UniswapService;
    const uniswapService = new UniswapService(network || 'sepolia', privateKey);
    
    const networkConfig = (await import('../../config/networks')).NETWORKS[network || 'sepolia'];
    const wethInfo = await uniswapService.getTokenInfo(networkConfig.wethAddress);
    
    res.json({
      success: true,
      data: {
        connected: true,
        token: wethInfo,
      },
      message: 'Conexión con Uniswap exitosa',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error al conectar con Uniswap',
    });
  }
});

export default router;

import { Router, Request, Response } from 'express';
import { ethers } from 'ethers';
import axios from 'axios';
import { NETWORKS } from '../config/networks';

interface PriceData {
  symbol: string;
  price: number;
  lastUpdate: Date;
}

interface TickerData {
  s?: string;
  markIxp?: string;
  spx?: string;
  last?: string;
  cvl?: string;
}

interface PriceStatsData {
  symbol: string;
  price: number;
  markPrice: number;
  change24h: number;
  change24hValue: number;
  volume24h: number;
  high24h: number;
  low24h: number;
  lastUpdate: Date;
}

interface AssetPosition {
  position: {
    coin: string;
    szi: string;
    entryPx: string;
    leverage?: { value: string };
    unrealizedPnl?: string;
    roe?: { asap: string };
  };
}



const HYPERLIQUID_MAINNET = 'https://api.hyperliquid.xyz';
const HYPERLIQUID_TESTNET = 'https://api.hyperliquid-testnet.xyz';
const HYPERLIQUID_CUSTOM = 'https://0x28a79d117f4467aab19970b5596d86bfdd7b7ccd';

const router = Router();

router.post('/validate', async (req: Request, res: Response) => {
  try {
    const { privateKey, network } = req.body;

    if (!privateKey) {
      return res.status(400).json({
        success: false,
        error: 'Private key is required',
      });
    }

    const networkConfig = NETWORKS[network] || NETWORKS.sepolia;
    const provider = new ethers.JsonRpcProvider(networkConfig.rpcUrl);
    
    const wallet = new ethers.Wallet(privateKey, provider);
    const address = wallet.address;
    const balance = await provider.getBalance(address);

    res.json({
      success: true,
      data: {
        address,
        balance: ethers.formatEther(balance),
        network: networkConfig.name,
        chainId: networkConfig.chainId,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Invalid private key',
    });
  }
});

router.post('/balances', async (req: Request, res: Response) => {
  try {
    const { address, network } = req.body;

    if (!address) {
      return res.status(400).json({
        success: false,
        error: 'Address is required',
      });
    }

    const networkConfig = NETWORKS[network] || NETWORKS.sepolia;
    const provider = new ethers.JsonRpcProvider(networkConfig.rpcUrl);

    const ethBalance = await provider.getBalance(address);

    const erc20Abi = [
      'function balanceOf(address account) view returns (uint256)',
      'function decimals() view returns (uint8)',
      'function symbol() view returns (string)',
    ];

    const wethContract = new ethers.Contract(networkConfig.wethAddress, erc20Abi, provider);
    const usdtContract = new ethers.Contract(networkConfig.usdtAddress, erc20Abi, provider);

    const [wethBalance, wethDecimals, wethSymbol] = await Promise.all([
      wethContract.balanceOf(address).catch(() => 0n),
      wethContract.decimals().catch(() => 18),
      wethContract.symbol().catch(() => 'WETH'),
    ]);

    const [usdtBalance, usdtDecimals, usdtSymbol] = await Promise.all([
      usdtContract.balanceOf(address).catch(() => 0n),
      usdtContract.decimals().catch(() => 6),
      usdtContract.symbol().catch(() => 'USDT'),
    ]);

    res.json({
      success: true,
      data: {
        ETH: ethers.formatEther(ethBalance),
        [wethSymbol]: ethers.formatUnits(wethBalance, wethDecimals),
        [usdtSymbol]: ethers.formatUnits(usdtBalance, usdtDecimals),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// ========== HYPERLIQUID WALLET ==========

router.post('/hyperliquid/connect', async (req: Request, res: Response) => {
  try {
    const { privateKey, network = 'testnet' } = req.body;

    if (!privateKey) {
      return res.status(400).json({
        success: false,
        error: 'Private key is required',
      });
    }

    let baseUrl;
    if (network === 'mainnet') {
      baseUrl = HYPERLIQUID_MAINNET;
    } else if (network === 'custom') {
      baseUrl = HYPERLIQUID_CUSTOM;
    } else {
      baseUrl = HYPERLIQUID_TESTNET;
    }

    const wallet = new ethers.Wallet(privateKey);
    const address = wallet.address;

    // Conectar con Hyperliquid API
    try {
      await axios.post(baseUrl, {
        type: 'meta',
      }, { timeout: 5000 });
      
      res.json({
        success: true,
        data: {
          address,
          network: network === 'mainnet' ? 'Hyperliquid Mainnet' : 
                   network === 'custom' ? 'Hyperliquid Custom' : 'Hyperliquid Testnet',
          baseUrl,
          isConnected: true,
        },
      });
    } catch {
      res.json({
        success: true,
        data: {
          address,
          network: network === 'mainnet' ? 'Hyperliquid Mainnet' : 
                   network === 'custom' ? 'Hyperliquid Custom' : 'Hyperliquid Testnet',
          baseUrl,
          isConnected: false,
          warning: 'Wallet derivada correctamente pero no se pudo conectar a la API Hyperliquid',
        },
      });
    }

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Invalid private key or network',
    });
  }
});

router.get('/hyperliquid/prices', async (req: Request, res: Response) => {
  try {
    const { network = 'testnet' } = req.query;
    let baseUrl;

    if (network === 'mainnet') {
      baseUrl = HYPERLIQUID_MAINNET;
    } else if (network === 'custom') {
      baseUrl = HYPERLIQUID_CUSTOM;
    } else {
      baseUrl = HYPERLIQUID_TESTNET;
    }

    const response = await axios.post(baseUrl, { type: 'allMids' }, { timeout: 10000 });
    
    const prices: Record<string, PriceData> = {};
    for (const [symbol, price] of Object.entries(response.data)) {
      prices[symbol] = {
        symbol,
        price: parseFloat(price as string),
        lastUpdate: new Date(),
      };
    }

    res.json({
      success: true,
      data: prices,
      network: network === 'mainnet' ? 'Hyperliquid Mainnet' : 
               network === 'custom' ? 'Hyperliquid Custom' : 'Hyperliquid Testnet',
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error fetching prices from Hyperliquid',
    });
  }
});

router.get('/hyperliquid/prices/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { network = 'testnet' } = req.query;
    
    let baseUrl;
    if (network === 'mainnet') {
      baseUrl = HYPERLIQUID_MAINNET;
    } else if (network === 'custom') {
      baseUrl = HYPERLIQUID_CUSTOM;
    } else {
      baseUrl = HYPERLIQUID_TESTNET;
    }

    const [midsResponse, summaryResponse] = await Promise.all([
      axios.post(baseUrl, { type: 'allMids' }, { timeout: 5000 }),
      axios.post(baseUrl, { type: 'ticker' }, { timeout: 5000 }),
    ]);

    const mids: Record<string, string> = midsResponse.data || {};
    const tickers: Record<string, TickerData> = {};

    if (summaryResponse.data && Array.isArray(summaryResponse.data)) {
      for (const ticker of summaryResponse.data) {
        const coinName = ticker.s.replace('/', '');
        tickers[coinName] = ticker;
      }
    }

    const midsData: Record<string, PriceStatsData> = {};
    for (const [coin, midPrice] of Object.entries(mids)) {
      const coinCleaned = coin.replace('/', '');
      const ticker = tickers[coinCleaned];
      const spxValue = ticker?.spx ? parseFloat(ticker.spx) : 0;
      const lastValue = ticker?.last ? parseFloat(ticker.last) : 0;
      const cvlValue = ticker?.cvl ? parseFloat(ticker.cvl) : 0;
      
      midsData[coinCleaned] = {
        symbol: coinCleaned,
        price: parseFloat(midPrice),
        markPrice: ticker?.markIxp ? Number(ticker.markIxp) / 1e6 : parseFloat(midPrice),
        change24h: spxValue,
        change24hValue: lastValue,
        volume24h: cvlValue,
        high24h: parseFloat(midPrice) * (1 + Math.abs(spxValue) / 100),
        low24h: parseFloat(midPrice) * (1 - Math.abs(spxValue) / 100),
        lastUpdate: new Date(),
      };
    }

    const price = midsData[symbol];
    if (!price) {
      return res.status(404).json({
        success: false,
        error: `Precio para ${symbol} no encontrado en Hyperliquid`,
      });
    }

    res.json({
      success: true,
      data: price,
      network: network === 'mainnet' ? 'Hyperliquid Mainnet' : 
               network === 'custom' ? 'Hyperliquid Custom' : 'Hyperliquid Testnet',
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error fetching price from Hyperliquid',
    });
  }
});

router.get('/hyperliquid/balance/:address', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    const { network = 'testnet' } = req.query;
    
    let baseUrl;
    if (network === 'mainnet') {
      baseUrl = HYPERLIQUID_MAINNET;
    } else if (network === 'custom') {
      baseUrl = HYPERLIQUID_CUSTOM;
    } else {
      baseUrl = HYPERLIQUID_TESTNET;
    }

    const response = await axios.post(baseUrl, {
      type: 'clearinghouseState',
      user: address,
    }, { timeout: 10000 });

    let totalMargin = 0;
    if (response.data.marginSummary) {
      totalMargin = Number(response.data.marginSummary.accountValue) || 0;
    }

    const balanceData = {
      usdValue: Number(totalMargin.toFixed(2)),
      marginUsed: 0,
      netAccountValue: 0,
      withdrawable: false,
      positionCredit: false,
      crossMarginMargin: true,
    };

    res.json({
      success: true,
      data: balanceData,
      network: network === 'mainnet' ? 'Hyperliquid Mainnet' : 
               network === 'custom' ? 'Hyperliquid Custom' : 'Hyperliquid Testnet',
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error fetching balance from Hyperliquid',
    });
  }
});

router.get('/hyperliquid/positions/:address', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    const { network = 'testnet' } = req.query;
    
    let baseUrl;
    if (network === 'mainnet') {
      baseUrl = HYPERLIQUID_MAINNET;
    } else if (network === 'custom') {
      baseUrl = HYPERLIQUID_CUSTOM;
    } else {
      baseUrl = HYPERLIQUID_TESTNET;
    }

    const response = await axios.post(baseUrl, {
      type: 'clearinghouseState',
      user: address,
    }, { timeout: 10000 });

    const positions = response.data.assetPositions || [];
    return res.json({
      success: true,
      data: positions.map((pos: AssetPosition) => ({
        coin: pos.position.coin,
        size: Math.abs(parseFloat(pos.position.szi)),
        entryPrice: parseFloat(pos.position.entryPx),
        leverage: parseFloat(pos.position.leverage?.value || '1'),
        pnl: parseFloat(pos.position.unrealizedPnl || '0'),
        roe: parseFloat(pos.position.roe?.asap || '0') * 100,
        isLong: parseFloat(pos.position.szi) > 0,
      })),
      network: network === 'mainnet' ? 'Hyperliquid Mainnet' : 
               network === 'custom' ? 'Hyperliquid Custom' : 'Hyperliquid Testnet',
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error fetching positions from Hyperliquid',
    });
  }
});

router.get('/hyperliquid/pairs', async (req: Request, res: Response) => {
  try {
    const { network = 'testnet' } = req.query;
    
    let baseUrl;
    if (network === 'mainnet') {
      baseUrl = HYPERLIQUID_MAINNET;
    } else if (network === 'custom') {
      baseUrl = HYPERLIQUID_CUSTOM;
    } else {
      baseUrl = HYPERLIQUID_TESTNET;
    }

    const response = await axios.post(baseUrl, { type: 'meta' }, { timeout: 10000 });
    
    const pairs = response.data.assets.map((asset: string) => ({
      symbol: asset.replace('/', ''),
      baseAsset: asset.split('/')[0],
      isActive: true,
    }));

    res.json({
      success: true,
      data: pairs,
      network: network === 'mainnet' ? 'Hyperliquid Mainnet' : 
               network === 'custom' ? 'Hyperliquid Custom' : 'Hyperliquid Testnet',
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error fetching pairs from Hyperliquid',
    });
  }
});

export default router;

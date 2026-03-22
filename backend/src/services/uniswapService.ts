import { ethers } from 'ethers';
import axios, { isAxiosError } from 'axios';
import { Pool, Position, nearestUsableTick, NonfungiblePositionManager } from '@uniswap/v3-sdk';
import { Token, CurrencyAmount, Percent } from '@uniswap/sdk-core';
import { NETWORKS } from '../config/networks';
import { LiquidityPool } from '../types';

interface QuoteResponse {
  quoteId?: string;
  amount?: string;
  tokenIn?: string;
  tokenOut?: string;
  priceImpact?: string;
  route?: Record<string, unknown>;
}

interface PositionInfo {
  tokenId: string;
  token0: string;
  token1: string;
  fee: number;
  tickLower: number;
  tickUpper: number;
  liquidity: string;
}

const UNISWAP_API_URL = 'https://trade-api.gateway.uniswap.org/v1';

const NPM_ABI = [
  'function mint(tuple(address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline)) external payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function positions(uint256 tokenId) external view returns (tuple(uint96 nonce, address operator, address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1))',
  'function decreaseLiquidity(tuple(uint256 tokenId, uint128 liquidity, uint256 amount0Min, uint256 amount1Min, uint256 deadline)) external payable returns (uint256 amount0, uint256 amount1)',
  'function collect(tuple(uint256 tokenId, address recipient, uint128 amount0Max, uint128 amount1Max)) external payable returns (uint256 amount0, uint256 amount1)',
];

const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function balanceOf(address account) external view returns (uint256)',
  'function decimals() external view returns (uint8)',
  'function symbol() external view returns (string)',
  'function name() external view returns (string)',
];

const TOKEN_ADDRESSES: Record<string, Record<string, string>> = {
  ethereum: {
    WETH: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    USDC: '0xA0b86a33E6441E6C7D3D4B4f6c7D8E9f0A1B2C3D',
    USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    WBTC: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
    LINK: '0x514910771AF9Ca656af840dff83E8264EcF986CA',
    UNI: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984',
    AAVE: '0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9',
    MKR: '0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2',
    SNX: '0xC011a73ee8576Fb46F5E1c5751cA3B9Fe0af2a6F',
  },
  sepolia: {
    WETH: '0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9',
    USDC: '0x6f14C02Fc1F78322cFd7d707aB90f18baD3B54f5',
    USDT: '0x6f14C02Fc1F78322cFd7d707aB90f18baD3B54f5',
  },
  arbitrum: {
    WETH: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1',
    USDC: '0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8',
    USDT: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    WBTC: '0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f',
    LINK: '0xf97f4df75117a78c1A5a0DBb814Af92458539FB4',
    UNI: '0xFa7F8980b0f1E64A2062791cc3b0871572f1F7f0',
    AAVE: '0xba5DdD1f9d7F570d94fE7A12fF6B9B1f00D1234',
    MKR: '0x7Df2bAaE4e5C8D0c8E8e8e8e8e8e8e8e8e8e8e8',
    SNX: '0x7Df2bAaE4e5C8D0c8E8e8e8e8e8e8e8e8e8e8e8',
  },
};

export class UniswapService {
  private provider: ethers.JsonRpcProvider;
  private network: string;
  private wallet?: ethers.Wallet;
  private apiKey?: string;

  constructor(network: string, privateKey?: string, rpcUrl?: string, apiKey?: string) {
    this.network = network;
    this.apiKey = apiKey;
    const networkConfig = NETWORKS[network];
    if (!networkConfig) {
      throw new Error(`Red ${network} no soportada`);
    }
    
    const url = rpcUrl || networkConfig.rpcUrl;
    this.provider = new ethers.JsonRpcProvider(url);
    
    if (privateKey) {
      this.wallet = new ethers.Wallet(privateKey, this.provider);
    }
  }

  setApiKey(apiKey: string) {
    this.apiKey = apiKey;
  }

  async getQuote(tokenIn: string, tokenOut: string, amount: string, swapper: string): Promise<QuoteResponse> {
    if (!this.apiKey) {
      throw new Error('API Key de Uniswap no configurada');
    }

    try {
      const response = await axios.post(
        `${UNISWAP_API_URL}/quote`,
        {
          generatePermitAsTransaction: false,
          autoSlippage: 'DEFAULT',
          routingPreference: 'BEST_PRICE',
          spreadOptimization: 'EXECUTION',
          urgency: 'urgent',
          permitAmount: 'FULL',
          type: 'EXACT_INPUT',
          amount: amount,
          tokenInChainId: '1',
          tokenOutChainId: '1',
          tokenIn: tokenIn,
          tokenOut: tokenOut,
          swapper: swapper,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'x-universal-router-version': '2.0',
          },
        }
      );
      return response.data;
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.error) {
        throw new Error(`Uniswap API: ${error.response.data.error}`);
      }
      throw error;
    }
  }

  setWallet(privateKey: string) {
    this.wallet = new ethers.Wallet(privateKey, this.provider);
  }

  getAddress(): string | undefined {
    return this.wallet?.address;
  }

  async getTokenInfo(address: string): Promise<{ symbol: string; name: string; decimals: number }> {
    const tokenContract = new ethers.Contract(address, ERC20_ABI, this.provider);
    const [symbol, name, decimals] = await Promise.all([
      tokenContract.symbol(),
      tokenContract.name(),
      tokenContract.decimals(),
    ]);
    return { symbol, name, decimals };
  }

  async getTokenBalance(tokenAddress: string, ownerAddress?: string): Promise<string> {
    const address = ownerAddress || this.wallet?.address;
    if (!address) {
      throw new Error('Dirección no proporcionada');
    }

    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
    const balance = await tokenContract.balanceOf(address);
    const decimals = await tokenContract.decimals();
    return ethers.formatUnits(balance, decimals);
  }

  async createLiquidityPool(poolConfig: LiquidityPool): Promise<{ tokenId: string; txHash: string; pool: LiquidityPool }> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    const networkConfig = NETWORKS[this.network];
    const npmAddress = networkConfig.uniswapPositionManager;

    const [token0Info, token1Info] = await Promise.all([
      this.getTokenInfo(poolConfig.tokenA),
      this.getTokenInfo(poolConfig.tokenB),
    ]);

    const token0 = new Token(
      networkConfig.chainId,
      poolConfig.tokenA,
      token0Info.decimals,
      token0Info.symbol
    );
    
    const token1 = new Token(
      networkConfig.chainId,
      poolConfig.tokenB,
      token1Info.decimals,
      token1Info.symbol
    );

    const [tokenA, tokenB] = token0.sortsBefore(token1) ? [token0, token1] : [token1, token0];

    const pool = new Pool(
      tokenA,
      tokenB,
      poolConfig.feeTier,
      '1',
      '0',
      0
    );

    const tickLower = nearestUsableTick(
      Math.log(poolConfig.lowerPrice) / Math.log(1.0001),
      pool.tickSpacing
    );
    
    const tickUpper = nearestUsableTick(
      Math.log(poolConfig.upperPrice) / Math.log(1.0001),
      pool.tickSpacing
    );

    const amountA = CurrencyAmount.fromRawAmount(
      tokenA,
      ethers.parseUnits(poolConfig.amountA, tokenA.decimals).toString()
    );
    
    const amountB = CurrencyAmount.fromRawAmount(
      tokenB,
      ethers.parseUnits(poolConfig.amountB, tokenB.decimals).toString()
    );

    const position = Position.fromAmounts({
      pool,
      tickLower,
      tickUpper,
      amount0: amountA.quotient,
      amount1: amountB.quotient,
      useFullPrecision: true,
    });

    const deadline = Math.floor(Date.now() / 1000) + 60 * 20;

    const { calldata, value } = NonfungiblePositionManager.addCallParameters(
      position,
      {
        slippageTolerance: new Percent(50, 10000),
        recipient: this.wallet.address,
        deadline,
      }
    );

    const tx = await this.wallet.sendTransaction({
      to: npmAddress,
      data: calldata,
      value,
    });

    const receipt = await tx.wait();
    
    const tokenId = this.parseTokenIdFromReceipt(receipt);

    const updatedPool: LiquidityPool = {
      ...poolConfig,
      uniswapPositionId: tokenId || '0',
      createdAt: new Date(),
      feesEarned: 0,
      impermanentLoss: 0,
      apr: 0,
    };

    return {
      tokenId: tokenId || '0',
      txHash: receipt?.hash || tx.hash,
      pool: updatedPool,
    };
  }

  async removeLiquidity(tokenId: string): Promise<{ amount0: string; amount1: string; txHash: string }> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    const networkConfig = NETWORKS[this.network];
    const npmAddress = networkConfig.uniswapPositionManager;
    const npmContract = new ethers.Contract(npmAddress, NPM_ABI, this.wallet);

    const position = await npmContract.positions(tokenId);
    const liquidity = position.liquidity;

    const deadline = Math.floor(Date.now() / 1000) + 60 * 20;

    const decreaseTx = await npmContract.decreaseLiquidity({
      tokenId,
      liquidity,
      amount0Min: 0,
      amount1Min: 0,
      deadline,
    });

    await decreaseTx.wait();

    const collectTx = await npmContract.collect({
      tokenId,
      recipient: this.wallet.address,
      amount0Max: ethers.MaxUint256,
      amount1Max: ethers.MaxUint256,
    });

    const receipt = await collectTx.wait();

    return {
      amount0: '0',
      amount1: '0',
      txHash: receipt.hash,
    };
  }

  async getPosition(tokenId: string): Promise<PositionInfo> {
    const networkConfig = NETWORKS[this.network];
    const npmAddress = networkConfig.uniswapPositionManager;
    const npmContract = new ethers.Contract(npmAddress, NPM_ABI, this.provider);

    const position = await npmContract.positions(tokenId);

    return {
      tokenId,
      token0: position.token0,
      token1: position.token1,
      fee: position.fee,
      tickLower: position.tickLower,
      tickUpper: position.tickUpper,
      liquidity: position.liquidity.toString(),
    };
  }

  async approveTokens(tokenAddress: string, spender: string, amount: string): Promise<string> {
    if (!this.wallet) {
      throw new Error('Wallet no configurada');
    }

    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.wallet);
    const tx = await tokenContract.approve(spender, amount);
    const receipt = await tx.wait();
    return receipt.hash;
  }

  async checkAllowance(tokenAddress: string, owner: string, spender: string): Promise<string> {
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
    const allowance = await tokenContract.allowance(owner, spender);
    return allowance.toString();
  }

  async getEthBalance(address?: string): Promise<string> {
    const addr = address || this.wallet?.address;
    if (!addr) {
      throw new Error('Dirección no proporcionada');
    }
    const balance = await this.provider.getBalance(addr);
    return ethers.formatEther(balance);
  }

  getPoolPriceRange(tickLower: number, tickUpper: number, token0Decimals: number, token1Decimals: number) {
    const priceLower = Math.pow(1.0001, tickLower) * Math.pow(10, token0Decimals - token1Decimals);
    const priceUpper = Math.pow(1.0001, tickUpper) * Math.pow(10, token0Decimals - token1Decimals);
    return { priceLower, priceUpper };
  }

  getTokenAddress(symbol: string): string | undefined {
    return TOKEN_ADDRESSES[this.network]?.[symbol];
  }

  getAvailableTokens(): string[] {
    return Object.keys(TOKEN_ADDRESSES[this.network] || {});
  }

  private parseTokenIdFromReceipt(receipt: ethers.TransactionReceipt | null): string | null {
    if (!receipt) return null;
    
    const eventSignature = ethers.id('IncreaseLiquidity(uint256,uint128,uint128)');
    const log = receipt.logs.find(l => l.topics[0] === eventSignature);
    
    if (log) {
      return ethers.getNumber(log.topics[1]).toString();
    }
    
    return null;
  }
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_STOP_LOSS_PERCENT = exports.DEFAULT_LEVERAGE = exports.FEE_TIERS = exports.HYPERLIQUID_CONFIG = exports.NETWORKS = void 0;
exports.NETWORKS = {
    ethereum: {
        chainId: 1,
        name: 'Ethereum Mainnet',
        rpcUrl: process.env.ETH_MAINNET_RPC || 'https://eth-mainnet.g.alchemy.com/v2/demo',
        isTestnet: false,
        uniswapFactory: '0x1F98431c8aD98523631AE4a59f267346ea31F984',
        uniswapPositionManager: '0xC36442b4a4522E871399CD717aBDD847Ab11FE88',
        wethAddress: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
        usdtAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    },
    sepolia: {
        chainId: 11155111,
        name: 'Sepolia Testnet',
        rpcUrl: process.env.ETH_SEPOLIA_RPC || 'https://eth-sepolia.g.alchemy.com/v2/demo',
        isTestnet: true,
        uniswapFactory: '0x1F98431c8aD98523631AE4a59f267346ea31F984',
        uniswapPositionManager: '0xC36442b4a4522E871399CD717aBDD847Ab11FE88',
        wethAddress: '0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9',
        usdtAddress: '0x6f14C02Fc1F78322cFd7d707aB90f18baD3B54f5',
    },
    arbitrum: {
        chainId: 42161,
        name: 'Arbitrum One',
        rpcUrl: process.env.ARBITRUM_RPC || 'https://arb-mainnet.g.alchemy.com/v2/demo',
        isTestnet: false,
        uniswapFactory: '0x1F98431c8aD98523631AE4a59f267346ea31F984',
        uniswapPositionManager: '0xC36442b4a4522E871399CD717aBDD847Ab11FE88',
        wethAddress: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1',
        usdtAddress: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    },
};
exports.HYPERLIQUID_CONFIG = {
    mainnet: {
        apiUrl: 'https://api.hyperliquid.xyz',
        wsUrl: 'wss://api.hyperliquid.xyz/ws',
    },
    testnet: {
        apiUrl: 'https://api.hyperliquid-testnet.xyz',
        wsUrl: 'wss://api.hyperliquid-testnet.xyz/ws',
    },
};
exports.FEE_TIERS = {
    LOWEST: 100, // 0.01%
    LOW: 500, // 0.05%
    MEDIUM: 3000, // 0.3%
    HIGH: 10000, // 1%
};
exports.DEFAULT_LEVERAGE = 10;
exports.DEFAULT_STOP_LOSS_PERCENT = 5;
//# sourceMappingURL=networks.js.map
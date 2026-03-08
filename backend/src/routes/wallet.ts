import { Router, Request, Response } from 'express';
import { ethers } from 'ethers';
import { NETWORKS } from '../../config/networks';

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

export default router;

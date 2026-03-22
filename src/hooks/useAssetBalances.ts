import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '@/contexts/Web3Context';
import type { AssetPrice } from '@/types';
import { marketApi } from '@/services/api';

interface AssetBalance {
  symbol: string;
  name: string;
  balance: number;
  price: number;
  valueUsd: number;
  change24h: number;
  icon?: string;
}

const SUPPORTED_ASSETS: Record<string, { name: string; icon?: string }> = {
  ETH: { name: 'Ether', icon: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png' },
};

export function useAssetBalances() {
  const { wallet, provider } = useWeb3();
  const [balances, setBalances] = useState<AssetBalance[]>([]);
  const [prices, setPrices] = useState<Record<string, AssetPrice>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPrices = useCallback(async () => {
    try {
      const data = await marketApi.getPrices(false);
      setPrices(data);
    } catch (err) {
      console.error('Error fetching prices:', err);
    }
  }, []);

  const formatBalance = useCallback((balance: bigint, decimals: number): number => {
    try {
      const normalized = ethers.formatUnits(balance, decimals);
      return parseFloat(normalized);
    } catch (err) {
      console.error('Error formatting balance:', err);
      return 0;
    }
  }, []);

  const formatWei = useCallback((wei: bigint): number => {
    try {
      return parseFloat(ethers.formatEther(wei));
    } catch (err) {
      console.error('Error formatting wei:', err);
      return 0;
    }
  }, []);

  const fetchBalances = useCallback(async () => {
    if (!wallet.address || !provider) {
      setBalances([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await fetchPrices();

      const signerOrProvider = provider;
      const ethBalance = await signerOrProvider.getBalance(wallet.address!);

      const assetBalances: AssetBalance[] = [
        {
          symbol: 'ETH',
          name: 'Ether',
          balance: formatWei(ethBalance),
          price: prices.ETH ? (prices.ETH.price as number) : 0,
          valueUsd: formatWei(ethBalance) * (prices.ETH?.price || 0),
          change24h: prices.ETH ? (prices.ETH.change24h as number) : 0,
          icon: SUPPORTED_ASSETS.ETH.icon,
        },
      ];

      try {
        const uniContract = new ethers.Contract(
          '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984', 
          [
            'function balanceOf(address) view returns (uint256)',
            'function decimals() view returns (uint8)',
            'function symbol() view returns (string)',
          ],
          signerOrProvider
        );

        const uniBalance = await uniContract.balanceOf(wallet.address!);
        const decimals = await uniContract.decimals();
        const symbol = await uniContract.symbol();
        const formattedBalance = formatBalance(uniBalance, decimals);

        if (formattedBalance > 0 && prices['UNI']) {
          assetBalances.push({
            symbol: symbol,
            name: 'Uniswap',
            balance: formattedBalance,
            price: prices['UNI'].price as number,
            valueUsd: formattedBalance * prices['UNI'].price,
            change24h: prices['UNI'].change24h as number,
          });
        }
      } catch (err) {
        console.error('Error fetching UNI balance:', err);
      }

      setBalances(assetBalances);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar balances');
    } finally {
      setLoading(false);
    }
  }, [wallet.address, provider, prices, formatBalance, formatWei, fetchPrices]);

  useEffect(() => {
    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [fetchBalances]);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  return { balances, loading, error, refresh: fetchBalances };
}

import { useState, useCallback } from 'react';
import { hyperliquidApi } from '@/services/api';

export type HyperliquidNetwork = 'testnet' | 'mainnet' | 'custom';

interface UseHyperliquidPricesReturn {
  prices: Record<string, AssetPriceData>;
  loading: boolean;
  error: string | null;
  fetchPrices: (network?: HyperliquidNetwork) => Promise<void>;
}

interface AssetPriceData {
  symbol?: string;
  price: number;
  change24h?: number;
  volume24h?: number;
}

export function useHyperliquidPrices(): UseHyperliquidPricesReturn {
  const [prices, setPrices] = useState<Record<string, AssetPriceData>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPrices = useCallback(async (network: HyperliquidNetwork = 'testnet') => {
    setLoading(true);
    setError(null);
    try {
      const pricesData = await hyperliquidApi.getPrices(network);
      setPrices(pricesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al obtener precios');
    } finally {
      setLoading(false);
    }
  }, []);

  return { prices, loading, error, fetchPrices };
}

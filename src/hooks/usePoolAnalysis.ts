import { useState, useEffect, useCallback, useRef } from 'react';
import { marketApi } from '@/services/api';
import type { AssetPrice } from '@/types';

export function usePoolAnalysis(testnet: boolean = false) {
  const [prices, setPrices] = useState<Record<string, AssetPrice>>({});
  const [candles, setCandles] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  const fetchCandles = useCallback(async (symbol: string) => {
    try {
      const data = await marketApi.getCandles(symbol, testnet, '4h', 30);
      if (isMounted.current) {
        setCandles(prev => ({ ...prev, [symbol]: data }));
      }
    } catch (err) {
      console.error('Error fetching candles:', err);
    }
  }, [testnet]);

  const fetchPrices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await marketApi.getPricesWithStats(testnet);
      if (isMounted.current) {
        setPrices(data);
      }
      
      Object.keys(data).forEach(symbol => {
        fetchCandles(symbol);
      });
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar precios');
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [testnet, fetchCandles]);

  useEffect(() => {
    isMounted.current = true;
    fetchPrices();
    const interval = setInterval(fetchPrices, 60 * 60 * 1000);
    return () => {
      isMounted.current = false;
      clearInterval(interval);
    };
  }, [fetchPrices]);

  const refresh = useCallback(async () => {
    await fetchPrices();
  }, [fetchPrices]);

  return { prices, candles, loading, error, refresh };
}

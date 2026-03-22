import { useState, useEffect, useCallback, useRef } from 'react';
import { marketApi } from '@/services/api';
import { AVAILABLE_PAIRS, type AssetPrice } from '@/types';

const SYMBOLS_TO_FETCH = AVAILABLE_PAIRS.filter(p => p.isActive).map(p => p.baseAsset);

interface CandleData {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export function usePoolAnalysis(testnet: boolean = false) {
  const [prices, setPrices] = useState<Record<string, AssetPrice>>({});
  const [candles, setCandles] = useState<Record<string, CandleData[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  const fetchCandles = useCallback(async (symbol: string) => {
    try {
      const data = await marketApi.getCandles(symbol, testnet, '4h', 30);
      if (isMounted.current && data && data.length > 0) {
        setCandles(prev => ({ ...prev, [symbol]: data }));
      }
    } catch (err) {
      console.error(`Error fetching candles for ${symbol}:`, err);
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
      
      const symbolsToFetch = Object.keys(data).filter(symbol => 
        SYMBOLS_TO_FETCH.some(s => symbol.includes(s))
      );
      
      for (const symbol of symbolsToFetch.slice(0, 5)) {
        await fetchCandles(symbol);
      }
      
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

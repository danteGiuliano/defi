import { useState, useEffect, useCallback } from 'react';
import { marketApi } from '@/services/api';
import type { AssetPrice, TradingPair, AccountBalance } from '@/types';

export function usePrices(testnet: boolean = false) {
  const [prices, setPrices] = useState<Record<string, AssetPrice>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchPrices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await marketApi.getPrices(testnet);
      setPrices(data);
      setLastRefresh(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar precios');
    } finally {
      setLoading(false);
    }
  }, [testnet]);

  const refreshPrices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await marketApi.refreshPrices(testnet);
      setPrices(data);
      setLastRefresh(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar precios');
    } finally {
      setLoading(false);
    }
  }, [testnet]);

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, 40000);
    return () => clearInterval(interval);
  }, [fetchPrices]);

  return { prices, loading, error, lastRefresh, refreshPrices };
}

export function usePrice(symbol: string, testnet: boolean = false) {
  const [price, setPrice] = useState<AssetPrice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPrice = useCallback(async () => {
    if (!symbol) return;
    setLoading(true);
    setError(null);
    try {
      const data = await marketApi.getPrice(symbol, testnet);
      setPrice(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar precio');
    } finally {
      setLoading(false);
    }
  }, [symbol, testnet]);

  useEffect(() => {
    fetchPrice();
    const interval = setInterval(fetchPrice, 40000);
    return () => clearInterval(interval);
  }, [fetchPrice]);

  return { price, loading, error, refresh: fetchPrice };
}

export function useTradingPairs() {
  const [pairs, setPairs] = useState<TradingPair[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPairs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await marketApi.getPairs();
      setPairs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar pares');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPairs();
  }, [fetchPairs]);

  return { pairs, loading, error, refresh: fetchPairs };
}

export function useAccountBalance(privateKey: string, testnet: boolean = false) {
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBalances = useCallback(async () => {
    if (!privateKey) return;
    setLoading(true);
    setError(null);
    try {
      const data = await marketApi.getBalance(privateKey, testnet);
      setBalances(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar balances');
    } finally {
      setLoading(false);
    }
  }, [privateKey, testnet]);

  useEffect(() => {
    fetchBalances();
    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [fetchBalances]);

  return { balances, loading, error, refresh: fetchBalances };
}

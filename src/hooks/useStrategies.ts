import { useState, useEffect, useCallback } from 'react';
import { strategyApi } from '@/services/api';
import type { Strategy, Position, LiquidityPool, TradeExecution, Alert } from '@/types';

export function useStrategies() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStrategies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await strategyApi.getAll();
      setStrategies(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar estrategias');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStrategies();
  }, [fetchStrategies]);

  const createStrategy = useCallback(async (data: {
    name: string;
    network: 'mainnet' | 'testnet';
    uniswapPrivateKey: string;
    hyperliquidPrivateKey: string;
    uniswapRpcUrl?: string;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const newStrategy = await strategyApi.create(data);
      setStrategies(prev => [...prev, newStrategy]);
      return newStrategy;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear estrategia');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const startStrategy = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      await strategyApi.start(id);
      setStrategies(prev =>
        prev.map(s => (s.id === id ? { ...s, isActive: true } : s))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar estrategia');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const stopStrategy = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      await strategyApi.stop(id);
      setStrategies(prev =>
        prev.map(s => (s.id === id ? { ...s, isActive: false } : s))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al detener estrategia');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteStrategy = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      await strategyApi.delete(id);
      setStrategies(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar estrategia');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const addPool = useCallback(async (strategyId: string, pool: Omit<LiquidityPool, 'id' | 'strategyId' | 'createdAt' | 'feesEarned' | 'impermanentLoss' | 'apr'>) => {
    setLoading(true);
    setError(null);
    try {
      const newPool = await strategyApi.addPool(strategyId, pool);
      setStrategies(prev =>
        prev.map(s => s.id === strategyId 
          ? { ...s, pools: [...s.pools, newPool] }
          : s
        )
      );
      return newPool;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al agregar pool');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const addPosition = useCallback(async (strategyId: string, position: Omit<Position, 'id' | 'strategyId' | 'openedAt' | 'isActive'>) => {
    setLoading(true);
    setError(null);
    try {
      const newPosition = await strategyApi.addPosition(strategyId, position);
      setStrategies(prev =>
        prev.map(s => s.id === strategyId 
          ? { ...s, positions: [...s.positions, newPosition] }
          : s
        )
      );
      return newPosition;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al agregar posición');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const closePosition = useCallback(async (strategyId: string, positionId: string) => {
    setLoading(true);
    setError(null);
    try {
      const trade = await strategyApi.closePosition(strategyId, positionId);
      setStrategies(prev =>
        prev.map(s => s.id === strategyId 
          ? { 
              ...s, 
              positions: s.positions.map(p => 
                p.id === positionId 
                  ? { ...p, isActive: false, closedAt: new Date().toISOString() }
                  : p
              )
            }
          : s
        )
      );
      return trade;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cerrar posición');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    strategies,
    loading,
    error,
    refresh: fetchStrategies,
    createStrategy,
    startStrategy,
    stopStrategy,
    deleteStrategy,
    addPool,
    addPosition,
    closePosition,
  };
}

export function useStrategyTrades(strategyId: string) {
  const [trades, setTrades] = useState<TradeExecution[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTrades = useCallback(async () => {
    if (!strategyId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await strategyApi.getTrades(strategyId);
      setTrades(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar trades');
    } finally {
      setLoading(false);
    }
  }, [strategyId]);

  useEffect(() => {
    fetchTrades();
    const interval = setInterval(fetchTrades, 30000);
    return () => clearInterval(interval);
  }, [fetchTrades]);

  return { trades, loading, error, refresh: fetchTrades };
}

export function useStrategyAlerts(strategyId: string) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    if (!strategyId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await strategyApi.getAlerts(strategyId);
      setAlerts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar alertas');
    } finally {
      setLoading(false);
    }
  }, [strategyId]);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  return { alerts, loading, error, refresh: fetchAlerts };
}

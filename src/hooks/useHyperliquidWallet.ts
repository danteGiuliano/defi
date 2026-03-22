import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { hyperliquidApi } from '@/services/api';

export type HyperliquidNetwork = 'testnet' | 'mainnet' | 'custom';

interface UseHyperliquidWalletReturn {
  address: string | null;
  connected: boolean;
  loading: boolean;
  error: string | null;
  connect: (privateKey: string, network: HyperliquidNetwork) => Promise<void>;
}

export function useHyperliquidWallet(): UseHyperliquidWalletReturn {
  const [address, setAddress] = useState<string | null>(null);

  const connectQuery = useQuery({
    queryKey: ['hyperliquid-balance', address],
    retry: false,
    enabled: !!address,
    queryFn: async () => {
      if (!address) throw new Error('Address required');
      return hyperliquidApi.getBalance(address);
    },
  });

  const connect = useCallback(async (privateKey: string, network: HyperliquidNetwork) => {
    const connection = await hyperliquidApi.connectWallet(privateKey, network);
    setAddress(connection.address);
  }, []);

  return {
    address,
    connected: !!address && connectQuery.isSuccess,
    loading: connectQuery.isPending || !!connectQuery.isFetching,
    error: connectQuery.error instanceof Error ? connectQuery.error.message : null,
    connect,
  };
}

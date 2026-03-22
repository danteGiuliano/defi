import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { ethers } from 'ethers';
import type { WalletState, NetworkConfig } from '@/types';

const NETWORKS: Record<number, NetworkConfig> = {
  1: {
    chainId: 1,
    name: 'Ethereum Mainnet',
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/demo',
    isTestnet: false,
    currencySymbol: 'ETH',
  },
  11155111: {
    chainId: 11155111,
    name: 'Sepolia Testnet',
    rpcUrl: 'https://eth-sepolia.g.alchemy.com/v2/demo',
    isTestnet: true,
    currencySymbol: 'ETH',
  },
  42161: {
    chainId: 42161,
    name: 'Arbitrum One',
    rpcUrl: 'https://arb-mainnet.g.alchemy.com/v2/demo',
    isTestnet: false,
    currencySymbol: 'ETH',
  },
  421614: {
    chainId: 421614,
    name: 'Arbitrum Sepolia',
    rpcUrl: 'https://arb-sepolia.g.alchemy.com/v2/demo',
    isTestnet: true,
    currencySymbol: 'ETH',
  },
};

interface Web3ContextType {
  wallet: WalletState;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: (chainId: number) => Promise<void>;
  getProvider: () => ethers.BrowserProvider | null;
  getSigner: () => Promise<ethers.JsonRpcSigner | null>;
  currentNetwork: NetworkConfig | null;
  availableNetworks: NetworkConfig[];
  provider: ethers.BrowserProvider | null;
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined);

export function Web3Provider({ children }: { children: React.ReactNode }) {
  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    isConnected: false,
    chainId: null,
    balance: '0',
  });
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);

  const availableNetworks = Object.values(NETWORKS);

  const currentNetwork = wallet.chainId ? NETWORKS[wallet.chainId] || null : null;

  const updateBalance = useCallback(async () => {
    if (provider && wallet.address) {
      try {
        const balance = await provider.getBalance(wallet.address);
        setWallet(prev => ({ ...prev, balance: ethers.formatEther(balance) }));
      } catch (error) {
        console.error('Error fetching balance:', error);
      }
    }
  }, [provider, wallet.address]);

  useEffect(() => {
    if (wallet.isConnected) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      updateBalance();
      const interval = setInterval(updateBalance, 30000);
      return () => clearInterval(interval);
    }
  }, [wallet.isConnected, updateBalance]);

  const disconnect = useCallback(() => {
    setWallet({
      address: null,
      isConnected: false,
      chainId: null,
      balance: '0',
    });
    setProvider(null);
  }, []);

  const connect = useCallback(async () => {
    if (typeof window.ethereum === 'undefined') {
      throw new Error('MetaMask is not installed');
    }

    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      await browserProvider.send('eth_requestAccounts', []);
      
      const signer = await browserProvider.getSigner();
      const address = await signer.getAddress();
      const network = await browserProvider.getNetwork();
      const chainId = Number(network.chainId);
      const balance = await browserProvider.getBalance(address);

      setProvider(browserProvider);
      setWallet({
        address,
        isConnected: true,
        chainId,
        balance: ethers.formatEther(balance),
      });

      window.ethereum.on('accountsChanged', (data: unknown) => {
        const accounts = data as string[];
        if (accounts.length === 0) {
          disconnect();
        } else {
          setWallet(prev => ({ ...prev, address: accounts[0] }));
        }
      });

      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });

    } catch (error) {
      console.error('Error connecting wallet:', error);
      throw error;
    }
  }, [disconnect]);

  const switchNetwork = useCallback(async (chainId: number) => {
    if (typeof window.ethereum === 'undefined') {
      throw new Error('MetaMask is not installed');
    }

    const network = NETWORKS[chainId];
    if (!network) {
      throw new Error('Network not supported');
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${chainId.toString(16)}` }],
      });
    } catch (switchError: unknown) {
      if (typeof switchError === 'object' && switchError !== null && 'code' in switchError && (switchError as { code: unknown }).code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: `0x${chainId.toString(16)}`,
                chainName: network.name,
                rpcUrls: [network.rpcUrl],
                nativeCurrency: {
                  name: network.currencySymbol,
                  symbol: network.currencySymbol,
                  decimals: 18,
                },
              },
            ],
          });
        } catch (addError) {
          console.error('Error adding network:', addError);
          throw addError;
        }
      } else {
        throw switchError;
      }
    }
  }, []);

  const getProvider = useCallback(() => provider, [provider]);

  const getSigner = useCallback(async () => {
    if (!provider) return null;
    return await provider.getSigner();
  }, [provider]);

  return (
    <Web3Context.Provider
      value={{
        wallet,
        connect,
        disconnect,
        switchNetwork,
        getProvider,
        getSigner,
        currentNetwork,
        availableNetworks,
        provider,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
}

/* eslint-disable react-refresh/only-export-components */
export function useWeb3() {
  const context = useContext(Web3Context);
  if (context === undefined) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
}

export type { WalletState, NetworkConfig } from '@/types';

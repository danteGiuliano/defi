import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useWeb3 } from '@/contexts/Web3Context';
import { Wallet, LogOut, ChevronDown, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { ConfigButton } from './ConfigDrawer';
import { useAssetBalances } from '@/hooks/useAssetBalances';
import { WalletAssets } from './WalletAssets';

export function WalletConnect() {
  const { wallet, connect, disconnect, currentNetwork, availableNetworks, switchNetwork } = useWeb3();
  const { balances, loading, refresh } = useAssetBalances();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      await connect();
      toast.success('Wallet conectada exitosamente');
      setIsOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al conectar wallet');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    disconnect();
    toast.info('Wallet desconectada');
  };

  const handleSwitchNetwork = async (chainId: number) => {
    try {
      await switchNetwork(chainId);
      toast.success('Red cambiada exitosamente');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al cambiar de red');
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (wallet.isConnected && wallet.address) {
    return (
      <div className="flex items-center gap-2">
        <ConfigButton />
        
        <WalletAssets 
          balances={balances}
          loading={loading}
          onRefresh={refresh}
        />
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              {currentNetwork?.name || 'Red Desconocida'}
              <ChevronDown className="w-4 h-4 rotate-180" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Cambiar Red</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {availableNetworks.map((network) => (
              <DropdownMenuItem
                key={network.chainId}
                onClick={() => handleSwitchNetwork(network.chainId)}
                className="flex items-center justify-between"
              >
                <span>{network.name}</span>
                {network.isTestnet && (
                  <Badge variant="secondary" className="text-xs">
                    Testnet
                  </Badge>
                )}
                {wallet.chainId === network.chainId && (
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="default" className="gap-2">
              <Wallet className="w-4 h-4" />
              {formatAddress(wallet.address)}
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Cuenta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="px-3 py-2">
              <p className="text-sm text-muted-foreground">ETH Balance</p>
              <p className="font-bold">{parseFloat(wallet.balance).toFixed(4)} ETH</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleDisconnect} className="text-red-600">
              <LogOut className="w-4 h-4 mr-2" />
              Desconectar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <ConfigButton />
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button className="gap-2">
          <Wallet className="w-4 h-4" />
          Conectar Wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Conectar Wallet</DialogTitle>
          <DialogDescription>
            Conecta tu wallet MetaMask para comenzar a usar DeFi Hedge Bot
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4">
          <Button
            onClick={handleConnect}
            disabled={isConnecting}
            className="w-full h-16 gap-3"
            size="lg"
          >
            <img
              src="https://raw.githubusercontent.com/MetaMask/brand-resources/master/SVG/metamask-fox.svg"
              alt="MetaMask"
              className="w-8 h-8"
            />
            <div className="flex flex-col items-start">
              <span className="font-semibold">MetaMask</span>
              <span className="text-xs text-muted-foreground">
                {isConnecting ? 'Conectando...' : 'Haz clic para conectar'}
              </span>
            </div>
          </Button>

          <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-yellow-800">
              Asegúrate de tener MetaMask instalado y estar conectado a la red correcta.
              Soportamos Ethereum Mainnet, Sepolia Testnet y Arbitrum.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </div>
  );
}

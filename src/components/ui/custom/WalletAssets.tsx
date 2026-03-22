import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fadeInUp, staggerChildren } from '@/components/ui/MotionWrapper';

interface AssetBalance {
  symbol: string;
  name: string;
  balance: number;
  price: number;
  valueUsd: number;
  change24h: number;
  icon?: string;
}

function ChangeIndicator({ change }: { change: number }) {
  const isPositive = change >= 0;
  return (
    <div className={cn(
      'flex items-center gap-1 text-xs',
      isPositive ? 'text-green-500' : 'text-red-500'
    )}>
      {isPositive ? (
        <TrendingUp className="w-3 h-3" />
      ) : (
        <TrendingDown className="w-3 h-3" />
      )}
      <span>{Math.abs(change).toFixed(2)}%</span>
    </div>
  );
}

function AssetRow({ asset }: { asset: AssetBalance }) {
  return (
    <motion.div
      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <div className="flex items-center gap-3">
        {asset.icon ? (
          <img
            src={asset.icon}
            alt={asset.symbol}
            className="w-8 h-8 rounded-full"
          />
        ) : (
          <div className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs',
            asset.change24h >= 0 
              ? 'bg-green-100 text-green-700' 
              : 'bg-red-100 text-red-700'
          )}>
            {asset.symbol.slice(0, 2)}
          </div>
        )}
        
        <div>
          <CardTitle className="text-sm">{asset.symbol}</CardTitle>
          <p className="text-xs text-muted-foreground">{asset.name}</p>
        </div>
      </div>

      <div className="text-right">
        <p className="font-medium">$ {asset.valueUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        <p className="text-xs text-muted-foreground">{asset.balance.toFixed(6)} {asset.symbol}</p>
        <div className="mt-1">
          <ChangeIndicator change={asset.change24h} />
        </div>
      </div>
    </motion.div>
  );
}

interface WalletAssetsProps {
  balances: AssetBalance[];
  loading: boolean;
  onRefresh: () => void;
}

export function WalletAssets({ balances, loading, onRefresh }: WalletAssetsProps) {
  const totalValue = balances.reduce((acc, asset) => acc + asset.valueUsd, 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <span>Balances de Wallet</span>
          </CardTitle>
          <Badge variant={balances.length > 0 ? "default" : "secondary"}>
            {balances.length} Activos
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
          <span className="text-sm text-muted-foreground">Valor Total</span>
          <span className="text-lg font-bold">
            ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="w-5 h-5 animate-spin mr-2" />
            <span className="text-sm text-muted-foreground">Cargando balances...</span>
          </div>
        ) : balances.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No se encontraron activos</p>
          </div>
        ) : (
          <motion.div 
            className="space-y-2"
            variants={staggerChildren}
            initial="hidden"
            animate="visible"
          >
            {balances.map((asset) => (
              <motion.div key={asset.symbol} variants={fadeInUp}>
                <AssetRow asset={asset} />
              </motion.div>
            ))}
          </motion.div>
        )}

        {!loading && balances.length > 0 && (
          <button
            onClick={onRefresh}
            className="w-full py-2 text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Actualizar balances
          </button>
        )}
      </CardContent>
    </Card>
  );
}

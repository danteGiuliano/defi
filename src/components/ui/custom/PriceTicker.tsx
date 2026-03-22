import { usePrices } from '@/hooks/usePrices';
import { RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface PriceTickerProps {
  testnet?: boolean;
}

export function PriceTicker({ testnet = false }: PriceTickerProps) {
  const { prices, loading, refreshPrices, lastRefresh } = usePrices(testnet);

  const formatPrice = (price: number) => {
    if (price >= 1000) {
      return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return price.toFixed(4);
  };

  const handleRefresh = async () => {
    try {
      await refreshPrices();
      toast.success('Precios actualizados');
    } catch (error) {
      toast.error('Error al actualizar precios');
    }
  };

  const formatVolume = (vol: number) => {
    if (!vol || vol === 0) return '--';
    if (vol >= 1e9) return `$${(vol / 1e9).toFixed(1)}B`;
    if (vol >= 1e6) return `$${(vol / 1e6).toFixed(1)}M`;
    if (vol >= 1e3) return `$${(vol / 1e3).toFixed(1)}K`;
    return `$${vol.toFixed(0)}`;
  };

  const displayedCoins = ['ETH', 'BTC', 'SOL', 'ARB', 'OP', 'LINK', 'UNI'];

  if (loading && Object.keys(prices).length === 0) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-16 w-36 flex-shrink-0" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 overflow-x-auto pb-2">
      {displayedCoins.map((coin) => {
        const assetPrice = prices[coin];
        if (!assetPrice) return null;

        const isPositive = assetPrice.change24h >= 0;

        return (
          <div
            key={coin}
            className="flex-shrink-0 bg-card border rounded-lg p-3 min-w-[150px] hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">{coin}</span>
                <span className="text-xs text-muted-foreground">/USD</span>
              </div>
              <Badge 
                variant={isPositive ? 'default' : 'destructive'}
                className="text-xs px-1.5 py-0"
              >
                {isPositive ? '+' : ''}{assetPrice.change24h.toFixed(2)}%
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold">
                ${formatPrice(assetPrice.price)}
              </span>
              {isPositive ? (
                <TrendingUp className="w-4 h-4 text-green-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500" />
              )}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Vol: {formatVolume(assetPrice.volume24h)}
            </div>
          </div>
        );
      })}
      
      <div className="flex flex-col gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="flex-shrink-0"
          onClick={handleRefresh}
          disabled={loading}
        >
          <RefreshCw className={cn('w-4 h-4', loading ? 'animate-spin' : '')} />
        </Button>
        <span className="text-xs text-muted-foreground">
          {lastRefresh.toLocaleTimeString()}
        </span>
      </div>
    </div>
  );
}

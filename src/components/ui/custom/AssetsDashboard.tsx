import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePrices } from '@/hooks/usePrices';
import { useStrategies } from '@/hooks/useStrategies';
import { 
  TrendingUp, 
  DollarSign, 
  BarChart3, 
  PieChart,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Zap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { fadeInUp } from '@/components/ui/MotionWrapper';

function PriceChange({ value }: { value: number }) {
  const isPositive = value >= 0;
  return (
    <div className={cn('flex items-center gap-1', isPositive ? 'text-green-500' : 'text-red-500')}>
      {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
      <span className="font-medium">{Math.abs(value).toFixed(2)}%</span>
    </div>
  );
}

function AssetCard({ 
  symbol, 
  price, 
  change24h, 
  volume24h,
  high24h,
  low24h,
  isTrending
}: { 
  symbol: string; 
  price: number; 
  change24h: number;
  volume24h: number;
  high24h: number;
  low24h: number;
  isTrending?: 'up' | 'down' | 'neutral';
}) {
  const isPositive = change24h >= 0;
  
  const formatVolume = (vol: number) => {
    if (vol >= 1e9) return `$${(vol / 1e9).toFixed(2)}B`;
    if (vol >= 1e6) return `$${(vol / 1e6).toFixed(2)}M`;
    if (vol >= 1e3) return `$${(vol / 1e3).toFixed(2)}K`;
    return `$${vol.toFixed(2)}`;
  };
  
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={cn(
                'w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm',
                isPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              )}>
                {symbol.slice(0, 2)}
              </div>
              <div>
                <CardTitle className="text-lg">{symbol}</CardTitle>
                <CardDescription>USD</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isTrending === 'up' && (
                <div className="flex items-center gap-1 text-green-500">
                  <TrendingUp className="w-4 h-4" />
                </div>
              )}
              {isTrending === 'down' && (
                <div className="flex items-center gap-1 text-red-500">
                  <TrendingUp className="w-4 h-4 rotate-180" />
                </div>
              )}
              <PriceChange value={change24h} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-3xl font-bold">${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Alto 24h</p>
              <p className="font-medium">${high24h.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Bajo 24h</p>
              <p className="font-medium">${low24h.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div className="col-span-2">
              <p className="text-muted-foreground">Volumen 24h</p>
              <p className={cn('font-medium', volume24h > 0 ? 'text-blue-600' : 'text-muted-foreground')}>
                {volume24h > 0 ? formatVolume(volume24h) : '--'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function StatCard({ 
  icon, 
  label, 
  value, 
  subtext,
  valueClassName 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string | number; 
  subtext: string;
  valueClassName?: string;
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center gap-2">
            {icon}
            {label}
          </CardDescription>
          <CardTitle className={cn('text-3xl', valueClassName)}>{value}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {subtext}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function StrategyStatsCard() {
  const { strategies } = useStrategies();
  
  const activeStrategies = strategies.filter(s => s.isActive);
  const totalProfit = strategies.reduce((acc, s) => acc + s.stats.netProfit, 0);
  const totalTrades = strategies.reduce((acc, s) => acc + s.stats.totalTrades, 0);
  const totalInvested = strategies.reduce((acc, s) => acc + s.stats.totalInvested, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <StatCard
        icon={<Layers className="w-4 h-4" />}
        label="Estrategias Activas"
        value={activeStrategies.length}
        subtext={`de ${strategies.length} totales`}
      />
      <StatCard
        icon={<DollarSign className="w-4 h-4" />}
        label="Invertido Total"
        value={`$${totalInvested.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
        subtext="En pools y posiciones"
      />
      <StatCard
        icon={<TrendingUp className="w-4 h-4" />}
        label="Ganancia Neta"
        value={`$${totalProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        subtext="Desde el inicio"
        valueClassName={totalProfit >= 0 ? 'text-green-500' : 'text-red-500'}
      />
      <StatCard
        icon={<Zap className="w-4 h-4" />}
        label="Operaciones"
        value={totalTrades}
        subtext="Trades ejecutados"
      />
    </div>
  );
}

function PoolPerformance() {
  const { strategies } = useStrategies();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChart className="w-5 h-5" />
          Pools de Liquidez
        </CardTitle>
        <CardDescription>
          Rendimiento de tus posiciones en Uniswap
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {strategies.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No hay estrategias activas
            </p>
          ) : (
            strategies.flatMap(s => s.pools.filter(p => p.isActive)).map((pool) => (
              <motion.div 
                key={pool.id} 
                className="p-4 bg-muted rounded-lg"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-medium">{pool.pair}</p>
                    <p className="text-sm text-muted-foreground">
                      Rango: ${pool.lowerPrice} - ${pool.upperPrice}
                    </p>
                  </div>
                  <Badge variant="default">Activo</Badge>
                </div>
                
                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Token A</p>
                    <p className="font-medium">{pool.amountA}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Token B</p>
                    <p className="font-medium">{pool.amountB}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Fee</p>
                    <p className="font-medium">{(pool.feeTier / 10000).toFixed(2)}%</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">APR</p>
                    <p className="font-medium text-green-500">{pool.apr.toFixed(2)}%</p>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function AssetsDashboard() {
  const { prices, loading, refreshPrices, lastRefresh } = usePrices(false);

  const handleRefresh = async () => {
    try {
      await refreshPrices();
      toast.success('Precios actualizados');
    } catch (error) {
      toast.error('Error al actualizar');
    }
  };

  const displayedAssets = ['ETH', 'BTC', 'SOL', 'ARB', 'OP', 'LINK', 'UNI'];

  return (
    <div className="space-y-6">
      <StrategyStatsCard />

      <Tabs defaultValue="prices" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="prices" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            Precios en Tiempo Real
          </TabsTrigger>
          <TabsTrigger value="pools" className="gap-2">
            <PieChart className="w-4 h-4" />
            Pools de Liquidez
          </TabsTrigger>
        </TabsList>

        <TabsContent value="prices" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium">Precios de Activos</h3>
              <p className="text-sm text-muted-foreground">
                Última actualización: {lastRefresh.toLocaleTimeString()}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={loading}>
              <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} />
              Actualizar
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedAssets.map((symbol) => {
              const assetPrice = prices[symbol];
              if (!assetPrice) return null;
              
              return (
                <motion.div
                  key={symbol}
                  variants={fadeInUp}
                  initial="hidden"
                  animate="visible"
                >
                  <AssetCard
                    symbol={symbol}
                    price={assetPrice.price}
                    change24h={assetPrice.change24h}
                    volume24h={assetPrice.volume24h}
                    high24h={assetPrice.high24h}
                    low24h={assetPrice.low24h}
                    isTrending={assetPrice.isTrending}
                  />
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="pools">
          <PoolPerformance />
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Loader2, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useState, useRef } from 'react';
import { usePoolAnalysis } from '@/hooks/usePoolAnalysis';
import { toast } from 'sonner';
import { AVAILABLE_PAIRS } from '@/types';

interface CandleData {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

function formatPrice(price: number) {
  return price.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatTime(timestamp: number) {
  const date = new Date(timestamp);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function formatVolume(volume: number) {
  if (volume >= 1_000_000) {
    return `${(volume / 1_000_000).toFixed(2)}M`;
  }
  if (volume >= 1_000) {
    return `${(volume / 1_000).toFixed(2)}K`;
  }
  return volume.toFixed(0);
}

interface AnalyzedPrice {
  time: string;
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

export function PoolAnalysis() {
  const [selectedSymbol, setSelectedSymbol] = useState<string>('ETH-USD');
  const { prices, candles, loading, refresh } = usePoolAnalysis(false);

  const [chartData, setChartData] = useState<AnalyzedPrice[]>([]);
  const isMounted = useRef(true);

  useEffect(() => {
    if (isMounted.current && candles[selectedSymbol]) {
      const parsedData: AnalyzedPrice[] = candles[selectedSymbol].map((c: CandleData) => ({
        time: formatTime(c.t),
        price: c.c,
        open: c.o,
        high: c.h,
        low: c.l,
        volume: c.v,
      }));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setChartData(parsedData);
    }
  }, [candles, selectedSymbol]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const currentPrice = prices[selectedSymbol]?.price || 0;
  const change24h = prices[selectedSymbol]?.change24h || 0;
  const volume24h = prices[selectedSymbol]?.volume24h || 0;
  const isPositive = change24h >= 0;

  const handleSymbolChange = (value: string) => {
    setSelectedSymbol(value);
  };

  const handleReload = async () => {
    try {
      await refresh();
      toast.success('Datos actualizados');
    } catch {
      toast.error('Error al actualizar');
    }
  };

  const availableSymbols = AVAILABLE_PAIRS.filter(p => p.isActive).map(p => p.symbol);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Análisis de Pools</h2>
          <p className="text-muted-foreground">Monitoreo de precios y tendencias de pools de liquidez</p>
        </div>
        <button
          onClick={handleReload}
          disabled={loading}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg border bg-card hover:bg-accent transition-colors',
            loading && 'opacity-50 cursor-not-allowed'
          )}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <TrendingUp className="w-4 h-4" />
          )}
          Actualizar
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>Precio de {selectedSymbol}</span>
                </CardTitle>
                <CardDescription>Temporalidad de 4 horas</CardDescription>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-3xl font-bold">${formatPrice(currentPrice)}</p>
                  <div className={cn('flex items-center gap-2 text-sm', isPositive ? 'text-green-500' : 'text-red-500')}>
                    {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                    <span>{Math.abs(change24h).toFixed(2)}% (24h)</span>
                  </div>
                </div>
                <Select value={selectedSymbol} onValueChange={handleSymbolChange}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Seleccionar símbolo" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableSymbols.map(symbol => (
                      <SelectItem key={symbol} value={symbol}>
                        {symbol}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading && chartData.length === 0 ? (
              <div className="h-[400px] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : chartData.length === 0 ? (
              <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                No hay datos disponibles
              </div>
            ) : (
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                    <XAxis 
                      dataKey="time" 
                      stroke="#888" 
                      fontSize={12} 
                      tickLine={false}
                    />
                    <YAxis 
                      domain={['auto', 'auto']} 
                      stroke="#888" 
                      fontSize={12} 
                      tickLine={false}
                      tickFormatter={(val) => `$${formatPrice(val)}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        borderColor: 'hsl(var(--border))',
                        color: 'hsl(var(--foreground))',
                      }}
                      formatter={(value: number, name: string) => {
                        if (name === 'Precio') {
                          return [`$${formatPrice(value)}`, name];
                        }
                        if (name === 'Volumen') {
                          return [formatVolume(value), name];
                        }
                        return [value, name];
                      }}
                      labelStyle={{ color: 'hsl(var(--muted-foreground))' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={false}
                      name="Precio"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estadísticas</CardTitle>
            <CardDescription>Resumen del pool seleccionado</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-1">Volatilidad (24h)</p>
              <p className={cn('text-2xl font-bold', isPositive ? 'text-green-500' : 'text-red-500')}>
                {change24h >= 0 ? '+' : ''}{change24h.toFixed(2)}%
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Volumen (24h)</p>
              <p className="text-2xl font-bold">${formatVolume(volume24h)}</p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Rango de precios (4h)</p>
              {chartData.length > 0 && (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Mínimo</span>
                    <span className="font-medium">${formatPrice(Math.min(...chartData.map(c => c.low)))}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Máximo</span>
                    <span className="font-medium">${formatPrice(Math.max(...chartData.map(c => c.high)))}</span>
                  </div>
                </>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Tendencia</p>
              {chartData.length > 1 && (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Apertura</span>
                    <span className="font-medium">${formatPrice(chartData[0].open)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Cierre actual</span>
                    <span className="font-medium">${formatPrice(chartData[chartData.length - 1].price)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Cambio (período)</span>
                    <span className={cn('font-medium', isPositive ? 'text-green-500' : 'text-red-500')}>
                      {isPositive ? '+' : ''}{((chartData[chartData.length - 1].price - chartData[0].open) / chartData[0].open * 100).toFixed(2)}%
                    </span>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

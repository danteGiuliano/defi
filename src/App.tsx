import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { fadeIn } from '@/components/ui/MotionWrapper';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { WalletConnect } from '@/components/ui/custom/WalletConnect';
import { PriceTicker } from '@/components/ui/custom/PriceTicker';
import { StrategyForm } from '@/components/ui/custom/StrategyForm';
import { StrategyList } from '@/components/ui/custom/StrategyList';
import { AssetsDashboard } from '@/components/ui/custom/AssetsDashboard';
import { PoolAnalysis } from '@/components/ui/custom/PoolAnalysis';
import { useStrategies } from '@/hooks/useStrategies';
import { Web3Provider } from '@/contexts/Web3Context';
import { ApiProvider } from '@/contexts/ApiContext';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { toast } from 'sonner';
import { 
  Shield, 
  TrendingUp, 
  Activity, 
  Plus, 
  Settings, 
  BookOpen,
  Github,
  Twitter,
  MessageCircle,
  BarChart3,
  Layers,
  Zap,
  DollarSign,
  LineChart
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import type { StrategyInput } from '@/types';

function Dashboard() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { strategies, loading, createStrategy, startStrategy, stopStrategy, deleteStrategy } = useStrategies();

  const handleCreateStrategy = async (data: StrategyInput) => {
    try {
      await createStrategy(data);
      toast.success('¡Estrategia creada exitosamente!');
      setIsCreateDialogOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al crear estrategia');
      throw error;
    }
  };

  const activeStrategies = strategies.filter(s => s.isActive);
  const totalInvested = strategies.reduce((acc, s) => acc + s.stats.totalInvested, 0);
  const netProfit = strategies.reduce((acc, s) => acc + s.stats.netProfit, 0);
  const totalTrades = strategies.reduce((acc, s) => acc + s.stats.totalTrades, 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">DeFi pool tradding</h1>
                <p className="text-xs text-muted-foreground">Trading Automatizado Multi-Par</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <WalletConnect />
            </div>
          </div>
        </div>
      </header>

      {/* Price Ticker */}
      <div className="border-b bg-muted/50">
        <div className="container mx-auto px-4 py-3">
          <PriceTicker />
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Layers className="w-4 h-4" />
                Estrategias Activas
              </CardDescription>
              <CardTitle className="text-3xl">{activeStrategies.length}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                de {strategies.length} totales
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Invertido Total
              </CardDescription>
              <CardTitle className="text-3xl">${totalInvested.toLocaleString('en-US', { maximumFractionDigits: 0 })}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                En pools y posiciones
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Ganancia Neta
              </CardDescription>
              <CardTitle className={cn('text-3xl', netProfit >= 0 ? 'text-green-500' : 'text-red-500')}>
                ${netProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Desde el inicio
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Operaciones
              </CardDescription>
              <CardTitle className="text-3xl">{totalTrades}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Trades ejecutados
              </p>
            </CardContent>
          </Card>
        </div>

        <Alert className="mb-6">
          <Activity className="h-4 w-4" />
          <AlertTitle>Estrategia de Hedging Multi-Par Automatizada</AlertTitle>
          <AlertDescription>
            Este bot crea pools de liquidez en Uniswap y posiciones de hedging en Hyperliquid 
            para múltiples pares. Soporta shorts automáticos con reapertura, stop loss y take profit 
            configurables por valor fijo o porcentaje.
          </AlertDescription>
        </Alert>

        {/* Tabs */}
        <Tabs defaultValue="strategies" className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <TabsList className="flex-wrap">
              <TabsTrigger value="strategies" className="gap-2">
                <Layers className="w-4 h-4" />
                Mis Estrategias
              </TabsTrigger>
              <TabsTrigger value="assets" className="gap-2">
                <BarChart3 className="w-4 h-4" />
                Activos y Pools
              </TabsTrigger>
              <TabsTrigger value="analysis" className="gap-2">
                <LineChart className="w-4 h-4" />
                Análisis de Pools
              </TabsTrigger>
              <TabsTrigger value="docs" className="gap-2">
                <BookOpen className="w-4 h-4" />
                Documentación
              </TabsTrigger>
            </TabsList>
            
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Nueva Estrategia
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Crear Nueva Estrategia</DialogTitle>
                </DialogHeader>
                <StrategyForm 
                  onSubmit={handleCreateStrategy} 
                  isSubmitting={loading} 
                />
              </DialogContent>
            </Dialog>
          </div>

          <TabsContent value="strategies" className="space-y-4">
            <AnimatePresence mode="wait">
              <motion.div
                key="strategies"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={fadeIn}
              >
                <StrategyList
                  strategies={strategies}
                  onStart={startStrategy}
                  onStop={stopStrategy}
                  onDelete={deleteStrategy}
                  loading={loading}
                />
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="assets">
            <AnimatePresence mode="wait">
              <motion.div
                key="assets"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={fadeIn}
              >
                <AssetsDashboard />
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="analysis">
            <AnimatePresence mode="wait">
              <motion.div
                key="analysis"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={fadeIn}
              >
                <PoolAnalysis />
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="docs">
            <AnimatePresence mode="wait">
              <motion.div
                key="docs"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={fadeIn}
              >
                <div className="grid gap-6 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BookOpen className="w-5 h-5" />
                        Cómo Funciona
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <h4 className="font-medium">1. Múltiples Pares</h4>
                        <p className="text-sm text-muted-foreground">
                          Opera con ETH, BTC, SOL, ARB, OP, LINK, UNI y más. Cada par tiene su propia 
                          configuración de pool y posiciones.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-medium">2. Pools + Posiciones</h4>
                        <p className="text-sm text-muted-foreground">
                          Crea pools de liquidez en Uniswap y posiciones de hedging en Hyperliquid 
                          para el mismo par, maximizando ganancias y protegiendo contra impermanent loss.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-medium">3. Reapertura Automática</h4>
                        <p className="text-sm text-muted-foreground">
                          Si el stop loss se ejecuta, el bot puede reabrir la posición automáticamente 
                          cuando el precio vuelva a ser favorable.
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Settings className="w-5 h-5" />
                        Configuración Avanzada
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <h4 className="font-medium">Stop Loss y Take Profit</h4>
                        <p className="text-sm text-muted-foreground">
                          Configura por porcentaje (ej: 5%) o por valor fijo (ej: $2100). 
                          Flexibilidad total para tu estrategia de riesgo.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-medium">Apalancamiento</h4>
                        <p className="text-sm text-muted-foreground">
                          Desde 1x hasta 50x dependiendo del par. Mayor apalancamiento = 
                          mayor exposición pero también mayor riesgo.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-medium">Monto Fijo</h4>
                        <p className="text-sm text-muted-foreground">
                          Especifica el monto en USD (ej: $30) y el bot calcula automáticamente 
                          el tamaño de posición según el apalancamiento.
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Shield className="w-5 h-5" />
                        Gestión de Riesgos
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <h4 className="font-medium">Cobertura Inteligente</h4>
                        <p className="text-sm text-muted-foreground">
                          Las posiciones de hedge compensan las pérdidas del pool cuando 
                          el precio se mueve fuera del rango.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-medium">Límites de Reapertura</h4>
                        <p className="text-sm text-muted-foreground">
                          Configura el máximo número de reaperturas para evitar 
                          sobre-exposición en mercados volátiles.
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <LineChart className="w-5 h-5" />
                        Monitoreo en Tiempo Real
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <h4 className="font-medium">Precios Actualizados</h4>
                        <p className="text-sm text-muted-foreground">
                          Precios de todos los pares actualizados cada 5 segundos 
                          desde Hyperliquid.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-medium">Estadísticas Completas</h4>
                        <p className="text-sm text-muted-foreground">
                          Visualiza P&L, win rate, APR de pools, ganancias totales 
                          y más métricas importantes.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="assets">
            <AssetsDashboard />
          </TabsContent>

          <TabsContent value="analysis">
            <PoolAnalysis />
          </TabsContent>

          <TabsContent value="docs">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5" />
                    Cómo Funciona
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">1. Múltiples Pares</h4>
                    <p className="text-sm text-muted-foreground">
                      Opera con ETH, BTC, SOL, ARB, OP, LINK, UNI y más. Cada par tiene su propia 
                      configuración de pool y posiciones.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">2. Pools + Posiciones</h4>
                    <p className="text-sm text-muted-foreground">
                      Crea pools de liquidez en Uniswap y posiciones de hedging en Hyperliquid 
                      para el mismo par, maximizando ganancias y protegiendo contra impermanent loss.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">3. Reapertura Automática</h4>
                    <p className="text-sm text-muted-foreground">
                      Si el stop loss se ejecuta, el bot puede reabrir la posición automáticamente 
                      cuando el precio vuelva a ser favorable.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    Configuración Avanzada
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Stop Loss y Take Profit</h4>
                    <p className="text-sm text-muted-foreground">
                      Configura por porcentaje (ej: 5%) o por valor fijo (ej: $2100). 
                      Flexibilidad total para tu estrategia de riesgo.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Apalancamiento</h4>
                    <p className="text-sm text-muted-foreground">
                      Desde 1x hasta 50x dependiendo del par. Mayor apalancamiento = 
                      mayor exposición pero también mayor riesgo.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Monto Fijo</h4>
                    <p className="text-sm text-muted-foreground">
                      Especifica el monto en USD (ej: $30) y el bot calcula automáticamente 
                      el tamaño de posición según el apalancamiento.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Gestión de Riesgos
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Cobertura Inteligente</h4>
                    <p className="text-sm text-muted-foreground">
                      Las posiciones de hedge compensan las pérdidas del pool cuando 
                      el precio se mueve fuera del rango.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Límites de Reapertura</h4>
                    <p className="text-sm text-muted-foreground">
                      Configura el máximo número de reaperturas para evitar 
                      sobre-exposición en mercados volátiles.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <LineChart className="w-5 h-5" />
                    Monitoreo en Tiempo Real
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Precios Actualizados</h4>
                    <p className="text-sm text-muted-foreground">
                      Precios de todos los pares actualizados cada 5 segundos 
                      desde Hyperliquid.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Estadísticas Completas</h4>
                    <p className="text-sm text-muted-foreground">
                      Visualiza P&L, win rate, APR de pools, ganancias totales 
                      y más métricas importantes.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t bg-muted/50 mt-12">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              <span className="font-semibold">DeFi Hedge Bot Pro</span>
            </div>
            <div className="flex items-center gap-6">
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-2">
                <Github className="w-4 h-4" />
                GitHub
              </a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-2">
                <Twitter className="w-4 h-4" />
                Twitter
              </a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Discord
              </a>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2024 DeFi Hedge Bot Pro. Usa bajo tu propia responsabilidad.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <ApiProvider>
        <Web3Provider>
          <Dashboard />
          <Toaster position="top-right" richColors />
        </Web3Provider>
      </ApiProvider>
    </ThemeProvider>
  );
}

export default App;

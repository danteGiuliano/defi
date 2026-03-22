import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { usePrices, useTradingPairs } from '@/hooks/usePrices';
import { marketApi } from '@/services/api';
import { Eye, EyeOff, Lock, Unlock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApiKeys } from '@/contexts/ApiContext';
import type { StrategyInput } from '@/types';

interface StrategyFormProps {
  onSubmit: (data: StrategyInput) => Promise<void>;
  isSubmitting?: boolean;
}

const FEE_TIERS = [
  { value: 100,   label: '0.01%', description: 'Para pares estables' },
  { value: 500,   label: '0.05%', description: 'Para pares correlacionados' },
  { value: 3000,  label: '0.3%',  description: 'Para la mayoría de pares' },
  { value: 10000, label: '1%',    description: 'Para pares exóticos' },
];

export function StrategyForm({ onSubmit, isSubmitting = false }: StrategyFormProps) {
  const { pairs } = useTradingPairs();
  const { prices } = usePrices(false);
  const { apiKeys } = useApiKeys();

  const [activeTab, setActiveTab] = useState('general');

  // ── General ──────────────────────────────────────────
  const [name, setName]       = useState('');
  const [network, setNetwork] = useState<'mainnet' | 'testnet'>('testnet');

  // ── Wallets ───────────────────────────────────────────
  const [uniswapApiKey,       setUniswapApiKey]       = useState('');
  const [hyperliquidPrivateKey,setHyperliquidPrivateKey]= useState('');
  const [uniswapRpcUrl,        setUniswapRpcUrl]        = useState('');
  const [showUniswapKey,       setShowUniswapKey]       = useState(false);
  const [showHyperliquidKey,   setShowHyperliquidKey]   = useState(false);
  const [validatedWallets,     setValidatedWallets]     = useState({ uniswap: false, hyperliquid: false });
  const [validating,           setValidating]           = useState({ uniswap: false, hyperliquid: false });

  // Load from global config
  useEffect(() => {
    if (apiKeys) {
      if (apiKeys.uniswap.apiKey && !uniswapApiKey) {
        setUniswapApiKey(apiKeys.uniswap.apiKey);
        setUniswapRpcUrl(apiKeys.uniswap.rpcUrl || '');
      }
      if (apiKeys.hyperliquid.privateKey && !hyperliquidPrivateKey) {
        setHyperliquidPrivateKey(apiKeys.hyperliquid.privateKey);
        setNetwork(apiKeys.hyperliquid.testnet ? 'testnet' : 'mainnet');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKeys]);

  // ── Pool config ───────────────────────────────────────
  const [selectedPair, setSelectedPair] = useState('ETH-USD');
  const [feeTier,      setFeeTier]      = useState(3000);
  const [lowerPrice,   setLowerPrice]   = useState('1800');
  const [upperPrice,   setUpperPrice]   = useState('2200');
  const [amountA,      setAmountA]      = useState('1');
  const [amountB,      setAmountB]      = useState('2000');

  // ── Position config ───────────────────────────────────
  const [positionType,       setPositionType]      = useState<'short' | 'long'>('short');
  const [positionSize,       setPositionSize]      = useState('30');
  const [leverage,           setLeverage]          = useState(10);
  const [stopLoss,           setStopLoss]          = useState('');
  const [stopLossType,       setStopLossType]      = useState<'percent' | 'fixed'>('percent');
  const [takeProfit,         setTakeProfit]        = useState('');
  const [takeProfitType,     setTakeProfitType]    = useState<'percent' | 'fixed'>('percent');
  const [isHedge,            setIsHedge]           = useState(true);

  // ── Auto reopen ───────────────────────────────────────
  const [autoReopen,           setAutoReopen]           = useState(true);
  const [reopenThreshold,      setReopenThreshold]      = useState('2');
  const [reopenThresholdType,  setReopenThresholdType]  = useState<'percent' | 'fixed'>('percent');
  const [maxReopens,           setMaxReopens]           = useState(5);

  const currentPrice = prices[selectedPair.split('-')[0]]?.price || 0;

  const calculateMargin = () => {
    const usdAmount = parseFloat(positionSize) || 0;
    return (usdAmount / leverage).toFixed(4);
  };

  const calculateSize = () => {
    const usdAmount = parseFloat(positionSize) || 0;
    if (!currentPrice) return '0';
    return ((usdAmount * leverage) / currentPrice).toFixed(4);
  };

  // ── Wallet validation ─────────────────────────────────
  const handleValidateWallet = async (type: 'uniswap' | 'hyperliquid') => {
    if (type === 'uniswap') {
      if (!uniswapApiKey) {
        toast.error('Por favor ingresa la API Key de Uniswap');
        return;
      }
      setValidating(prev => ({ ...prev, [type]: true }));
      try {
        if (uniswapApiKey.length >= 10) {
          toast.success(`Uniswap API Key configurada correctamente`);
          setValidatedWallets(prev => ({ ...prev, [type]: true }));
        } else {
          throw new Error('API Key inválida');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error de validación';
        toast.error(`Error al validar Uniswap: ${msg}`);
        setValidatedWallets(prev => ({ ...prev, [type]: false }));
      } finally {
        setValidating(prev => ({ ...prev, [type]: false }));
      }
      return;
    }

    const privateKey = hyperliquidPrivateKey;
    if (!privateKey) {
      toast.error('Por favor ingresa una clave privada');
      return;
    }

    setValidating(prev => ({ ...prev, [type]: true }));
    try {
      const balances = await marketApi.getBalance(privateKey, network === 'testnet');
      toast.success(`Hyperliquid validado. Balance: ${balances[0]?.total ?? 0} USDC`);
      setValidatedWallets(prev => ({ ...prev, [type]: true }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error de validación';
      toast.error(`Error al validar ${type}: ${msg}`);
      setValidatedWallets(prev => ({ ...prev, [type]: false }));
    } finally {
      setValidating(prev => ({ ...prev, [type]: false }));
    }
  };

  // ── Submit ────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('El nombre de la estrategia es requerido');
      setActiveTab('general');
      return;
    }

    if (!uniswapApiKey || !hyperliquidPrivateKey) {
      toast.error('La API Key de Uniswap y Private Key de Hyperliquid son requeridas');
      setActiveTab('wallets');
      return;
    }

    if (!validatedWallets.uniswap || !validatedWallets.hyperliquid) {
      toast.error('Por favor valida ambas wallets antes de continuar');
      setActiveTab('wallets');
      return;
    }

    // Build complete payload including pool + position config
    const data = {
      // Basic
      name: name.trim(),
      network,

      // Credentials
      uniswapApiKey,
      hyperliquidPrivateKey,
      uniswapRpcUrl: uniswapRpcUrl || undefined,

      // Pool configuration
      pool: {
        pair:       selectedPair,
        tokenA:     selectedPair.split('-')[0],
        tokenB:     'USDC',
        feeTier,
        lowerPrice: parseFloat(lowerPrice),
        upperPrice: parseFloat(upperPrice),
        amountA,
        amountB,
        isActive:   true,
      },

      // Position configuration
      position: {
        type:           positionType,
        pair:           selectedPair,
        size:           parseFloat(calculateSize()),
        entryPrice:     currentPrice,
        leverage,
        margin:         parseFloat(calculateMargin()),
        stopLoss:       stopLoss       ? parseFloat(stopLoss)    : undefined,
        stopLossType,
        takeProfit:     takeProfit     ? parseFloat(takeProfit)  : undefined,
        takeProfitType,
        isHedge,
      },

      // Auto reopen
      autoReopen: {
        enabled:       autoReopen,
        threshold:     parseFloat(reopenThreshold) || 2,
        thresholdType: reopenThresholdType,
        maxReopens,
      },

      // Monitoring defaults
      monitoring: {
        checkInterval:      60,
        priceDeviationAlert: 5,
      },
    };

    await onSubmit(data);
  };

  const bothValidated = validatedWallets.uniswap && validatedWallets.hyperliquid;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="wallets">
            Wallets
            {bothValidated && <CheckCircle2 className="ml-1 w-3 h-3 text-green-500" />}
          </TabsTrigger>
          <TabsTrigger value="pool">Pool Uniswap</TabsTrigger>
          <TabsTrigger value="position">Posición HL</TabsTrigger>
        </TabsList>

        {/* ── GENERAL ───────────────────────────────────── */}
        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración General</CardTitle>
              <CardDescription>Parámetros básicos de la estrategia</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Nombre de la Estrategia *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mi Estrategia de Hedging"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Red</Label>
                <Select value={network} onValueChange={(v: 'mainnet' | 'testnet') => setNetwork(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="testnet">
                      <div className="flex items-center gap-2">
                        Testnet (Sepolia)
                        <Badge variant="secondary">Recomendado</Badge>
                      </div>
                    </SelectItem>
                    <SelectItem value="mainnet">Mainnet (Producción)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Par de Trading</Label>
                <Select value={selectedPair} onValueChange={setSelectedPair}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pairs.length > 0 ? pairs.map((pair) => (
                      <SelectItem key={pair.symbol} value={pair.symbol}>
                        {pair.symbol} (Max {pair.maxLeverage}x)
                      </SelectItem>
                    )) : (
                      // Fallback si el backend no responde
                      ['ETH-USD','BTC-USD','SOL-USD','ARB-USD','OP-USD','LINK-USD'].map(s => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {currentPrice > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Precio actual: ${currentPrice.toFixed(2)}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── WALLETS ───────────────────────────────────── */}
        <TabsContent value="wallets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración de Wallets</CardTitle>
              <CardDescription>Claves privadas para operar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Uniswap */}
              <div className="space-y-2">
                <Label>API Key Uniswap *</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type={showUniswapKey ? 'text' : 'password'}
                      value={uniswapApiKey}
                      onChange={(e) => {
                        setUniswapApiKey(e.target.value);
                        setValidatedWallets(prev => ({ ...prev, uniswap: false }));
                      }}
                      placeholder="l9zxO2dnZiUkUPePbgCnpijrBQI1Hmjt3RReELlA9yc"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2"
                      onClick={() => setShowUniswapKey(!showUniswapKey)}
                    >
                      {showUniswapKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant={validatedWallets.uniswap ? 'default' : 'outline'}
                    onClick={() => handleValidateWallet('uniswap')}
                    disabled={validating.uniswap || !uniswapApiKey}
                  >
                    {validating.uniswap
                      ? 'Validando...'
                      : validatedWallets.uniswap
                        ? <><Lock className="w-4 h-4 mr-2" />OK</>
                        : <><Unlock className="w-4 h-4 mr-2" />Validar</>}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>RPC URL (Opcional)</Label>
                <Input
                  value={uniswapRpcUrl}
                  onChange={(e) => setUniswapRpcUrl(e.target.value)}
                  placeholder="https://eth-mainnet.g.alchemy.com/v2/..."
                />
              </div>

              {/* Hyperliquid */}
              <div className="space-y-2">
                <Label>Clave Privada Hyperliquid *</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type={showHyperliquidKey ? 'text' : 'password'}
                      value={hyperliquidPrivateKey}
                      onChange={(e) => {
                        setHyperliquidPrivateKey(e.target.value);
                        setValidatedWallets(prev => ({ ...prev, hyperliquid: false }));
                      }}
                      placeholder="0x..."
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2"
                      onClick={() => setShowHyperliquidKey(!showHyperliquidKey)}
                    >
                      {showHyperliquidKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant={validatedWallets.hyperliquid ? 'default' : 'outline'}
                    onClick={() => handleValidateWallet('hyperliquid')}
                    disabled={validating.hyperliquid || !hyperliquidPrivateKey}
                  >
                    {validating.hyperliquid
                      ? 'Validando...'
                      : validatedWallets.hyperliquid
                        ? <><Lock className="w-4 h-4 mr-2" />OK</>
                        : <><Unlock className="w-4 h-4 mr-2" />Validar</>}
                  </Button>
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  <strong>Seguridad:</strong> Las claves privadas se usan solo para firmar
                  transacciones. Usa wallets dedicadas con fondos limitados.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── POOL UNISWAP ──────────────────────────────── */}
        <TabsContent value="pool" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pool de Liquidez Uniswap</CardTitle>
              <CardDescription>Liquidez concentrada en el rango configurado</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Fee Tier</Label>
                <Select value={feeTier.toString()} onValueChange={(v) => setFeeTier(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FEE_TIERS.map((tier) => (
                      <SelectItem key={tier.value} value={tier.value.toString()}>
                        {tier.label} — {tier.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Precio Inferior ($)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={lowerPrice}
                    onChange={(e) => setLowerPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Precio Superior ($)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={upperPrice}
                    onChange={(e) => setUpperPrice(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cantidad Token A ({selectedPair.split('-')[0]})</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.001"
                    value={amountA}
                    onChange={(e) => setAmountA(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Cantidad Token B (USDC)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={amountB}
                    onChange={(e) => setAmountB(e.target.value)}
                  />
                </div>
              </div>

              {currentPrice > 0 && (
                <div className="p-3 bg-muted rounded-lg text-sm space-y-1">
                  <p>Precio actual: <strong>${currentPrice.toFixed(2)}</strong></p>
                  <p className={parseFloat(lowerPrice) <= currentPrice && currentPrice <= parseFloat(upperPrice)
                    ? 'text-green-600' : 'text-red-500'}>
                    {parseFloat(lowerPrice) <= currentPrice && currentPrice <= parseFloat(upperPrice)
                      ? '✓ Precio dentro del rango'
                      : '⚠ Precio fuera del rango — revisa los límites'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── POSICIÓN HYPERLIQUID ──────────────────────── */}
        <TabsContent value="position" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Posición en Hyperliquid</CardTitle>
              <CardDescription>Configuración de trading con apalancamiento</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Tipo de Posición</Label>
                <Select value={positionType} onValueChange={(v: 'short' | 'long') => setPositionType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="short">Short (Cobertura contra caída)</SelectItem>
                    <SelectItem value="long">Long (Especulativo)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-3">
                <Switch checked={isHedge} onCheckedChange={setIsHedge} />
                <Label>Es posición de cobertura (hedge)</Label>
              </div>

              <div className="space-y-2">
                <Label>Monto en USD: <strong>${positionSize}</strong></Label>
                <Slider
                  value={[parseFloat(positionSize) || 0]}
                  onValueChange={([v]) => setPositionSize(v.toString())}
                  min={10}
                  max={10000}
                  step={10}
                />
              </div>

              <div className="space-y-2">
                <Label>Apalancamiento: <strong>{leverage}x</strong></Label>
                <Slider
                  value={[leverage]}
                  onValueChange={([v]) => setLeverage(v)}
                  min={1}
                  max={50}
                  step={1}
                />
              </div>

              <div className="p-3 bg-muted rounded-lg text-sm space-y-1">
                <p>Tamaño: <strong>{calculateSize()} {selectedPair.split('-')[0]}</strong></p>
                <p>Margen requerido: <strong>${calculateMargin()} USDC</strong></p>
              </div>

              {/* Stop Loss */}
              <div className="space-y-2">
                <Label>Stop Loss (Opcional)</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="0"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    placeholder={stopLossType === 'percent' ? 'ej: 5' : 'ej: 2100'}
                    className="flex-1"
                  />
                  <Select value={stopLossType} onValueChange={(v: 'percent' | 'fixed') => setStopLossType(v)}>
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">%</SelectItem>
                      <SelectItem value="fixed">Precio $</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {stopLoss && currentPrice > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Se activará a: ${stopLossType === 'percent'
                      ? (currentPrice * (1 + parseFloat(stopLoss) / 100)).toFixed(2)
                      : stopLoss}
                  </p>
                )}
              </div>

              {/* Take Profit */}
              <div className="space-y-2">
                <Label>Take Profit (Opcional)</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="0"
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    placeholder={takeProfitType === 'percent' ? 'ej: 10' : 'ej: 1600'}
                    className="flex-1"
                  />
                  <Select value={takeProfitType} onValueChange={(v: 'percent' | 'fixed') => setTakeProfitType(v)}>
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">%</SelectItem>
                      <SelectItem value="fixed">Precio $</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Auto Reopen */}
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Reapertura Automática</Label>
                    <p className="text-sm text-muted-foreground">Reabrir posición tras stop loss</p>
                  </div>
                  <Switch checked={autoReopen} onCheckedChange={setAutoReopen} />
                </div>

                {autoReopen && (
                  <div className="space-y-4 pl-4 border-l-2 border-primary">
                    <div className="space-y-2">
                      <Label>Umbral de Reapertura</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          min="0"
                          value={reopenThreshold}
                          onChange={(e) => setReopenThreshold(e.target.value)}
                          placeholder="2"
                          className="flex-1"
                        />
                        <Select value={reopenThresholdType} onValueChange={(v: 'percent' | 'fixed') => setReopenThresholdType(v)}>
                          <SelectTrigger className="w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="percent">%</SelectItem>
                            <SelectItem value="fixed">USD</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Máx. Reaperturas: <strong>{maxReopens}</strong></Label>
                      <Slider
                        value={[maxReopens]}
                        onValueChange={([v]) => setMaxReopens(v)}
                        min={1}
                        max={20}
                        step={1}
                      />
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Submit */}
      <div className="space-y-2">
        {!bothValidated && (
          <p className="text-sm text-amber-600 text-center">
            ⚠ Valida ambas wallets en la pestaña "Wallets" para continuar
          </p>
        )}
        <Button
          type="submit"
          className="w-full"
          size="lg"
          disabled={isSubmitting || !bothValidated || !name.trim()}
        >
          {isSubmitting ? 'Creando Estrategia...' : 'Crear Estrategia'}
        </Button>
      </div>
    </form>
  );
}
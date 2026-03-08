import { useState } from 'react';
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
import { Eye, EyeOff, Lock, Unlock, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface StrategyFormProps {
  onSubmit: (data: any) => Promise<void>;
  isSubmitting?: boolean;
}

const FEE_TIERS = [
  { value: 100, label: '0.01%', description: 'Para pares estables' },
  { value: 500, label: '0.05%', description: 'Para pares correlacionados' },
  { value: 3000, label: '0.3%', description: 'Para la mayoría de pares' },
  { value: 10000, label: '1%', description: 'Para pares exóticos' },
];

export function StrategyForm({ onSubmit, isSubmitting = false }: StrategyFormProps) {
  const { pairs } = useTradingPairs();
  const { prices } = usePrices(false);
  
  const [activeTab, setActiveTab] = useState('general');
  
  // General
  const [name, setName] = useState('');
  const [network, setNetwork] = useState<'mainnet' | 'testnet'>('testnet');
  
  // Wallets
  const [uniswapPrivateKey, setUniswapPrivateKey] = useState('');
  const [hyperliquidPrivateKey, setHyperliquidPrivateKey] = useState('');
  const [uniswapRpcUrl, setUniswapRpcUrl] = useState('');
  const [showUniswapKey, setShowUniswapKey] = useState(false);
  const [showHyperliquidKey, setShowHyperliquidKey] = useState(false);
  const [validatedWallets, setValidatedWallets] = useState({ uniswap: false, hyperliquid: false });
  const [validating, setValidating] = useState({ uniswap: false, hyperliquid: false });
  
  // Pool config
  const [selectedPair, setSelectedPair] = useState('ETH-USD');
  const [feeTier, setFeeTier] = useState(3000);
  const [lowerPrice, setLowerPrice] = useState('1800');
  const [upperPrice, setUpperPrice] = useState('2200');
  const [amountA, setAmountA] = useState('1');
  const [amountB, setAmountB] = useState('2000');
  
  // Position config
  const [positionType, setPositionType] = useState<'short' | 'long'>('short');
  const [positionSize, setPositionSize] = useState('30');
  const [leverage, setLeverage] = useState(10);
  const [margin, setMargin] = useState('3');
  const [stopLoss, setStopLoss] = useState('');
  const [stopLossType, setStopLossType] = useState<'percent' | 'fixed'>('percent');
  const [takeProfit, setTakeProfit] = useState('');
  const [takeProfitType, setTakeProfitType] = useState<'percent' | 'fixed'>('percent');
  const [isHedge, setIsHedge] = useState(true);
  
  // Auto reopen
  const [autoReopen, setAutoReopen] = useState(true);
  const [reopenThreshold, setReopenThreshold] = useState('2');
  const [reopenThresholdType, setReopenThresholdType] = useState<'percent' | 'fixed'>('percent');
  const [maxReopens, setMaxReopens] = useState(5);

  const currentPrice = prices[selectedPair.split('-')[0]]?.price || 0;

  const handleValidateWallet = async (type: 'uniswap' | 'hyperliquid') => {
    const privateKey = type === 'uniswap' ? uniswapPrivateKey : hyperliquidPrivateKey;
    
    if (!privateKey) {
      toast.error('Por favor ingresa una clave privada');
      return;
    }

    setValidating(prev => ({ ...prev, [type]: true }));
    try {
      if (type === 'hyperliquid') {
        const balances = await marketApi.getBalance(privateKey, network === 'testnet');
        toast.success(`Hyperliquid validado. Balance: ${balances[0]?.total || 0} USDC`);
      } else {
        const balances = await marketApi.getUniswapBalances(privateKey, network === 'mainnet' ? 'ethereum' : 'sepolia', uniswapRpcUrl);
        toast.success(`Uniswap validado. ETH: ${balances.ETH?.slice(0, 6) || '0'}`);
      }
      setValidatedWallets(prev => ({ ...prev, [type]: true }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error de validación');
      setValidatedWallets(prev => ({ ...prev, [type]: false }));
    } finally {
      setValidating(prev => ({ ...prev, [type]: false }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validatedWallets.uniswap || !validatedWallets.hyperliquid) {
      toast.error('Por favor valida ambas wallets antes de crear la estrategia');
      return;
    }

    const data = {
      name,
      network,
      uniswapPrivateKey,
      hyperliquidPrivateKey,
      uniswapRpcUrl,
    };

    await onSubmit(data);
  };

  const calculatePositionFromUsd = () => {
    const usdAmount = parseFloat(positionSize) || 0;
    const size = (usdAmount * leverage) / currentPrice;
    const marginRequired = usdAmount / leverage;
    setMargin(marginRequired.toFixed(4));
    return size;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="wallets">Wallets</TabsTrigger>
          <TabsTrigger value="pool">Pool Uniswap</TabsTrigger>
          <TabsTrigger value="position">Posición Hyperliquid</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración General</CardTitle>
              <CardDescription>Configura los parámetros básicos de la estrategia</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Nombre de la Estrategia</Label>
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
                    {pairs.map((pair) => (
                      <SelectItem key={pair.symbol} value={pair.symbol}>
                        {pair.symbol} (Max {pair.maxLeverage}x)
                      </SelectItem>
                    ))}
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

        <TabsContent value="wallets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración de Wallets</CardTitle>
              <CardDescription>Ingresa las claves privadas para operar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Uniswap Wallet */}
              <div className="space-y-2">
                <Label>Clave Privada Uniswap</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type={showUniswapKey ? 'text' : 'password'}
                      value={uniswapPrivateKey}
                      onChange={(e) => setUniswapPrivateKey(e.target.value)}
                      placeholder="0x..."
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
                    disabled={validating.uniswap || !uniswapPrivateKey}
                  >
                    {validating.uniswap ? 'Validando...' : validatedWallets.uniswap ? <><Lock className="w-4 h-4 mr-2" /> OK</> : <><Unlock className="w-4 h-4 mr-2" /> Validar</>}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>RPC URL Uniswap (Opcional)</Label>
                <Input
                  value={uniswapRpcUrl}
                  onChange={(e) => setUniswapRpcUrl(e.target.value)}
                  placeholder="https://eth-mainnet.g.alchemy.com/v2/..."
                />
              </div>

              {/* Hyperliquid Wallet */}
              <div className="space-y-2">
                <Label>Clave Privada Hyperliquid</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type={showHyperliquidKey ? 'text' : 'password'}
                      value={hyperliquidPrivateKey}
                      onChange={(e) => setHyperliquidPrivateKey(e.target.value)}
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
                    {validating.hyperliquid ? 'Validando...' : validatedWallets.hyperliquid ? <><Lock className="w-4 h-4 mr-2" /> OK</> : <><Unlock className="w-4 h-4 mr-2" /> Validar</>}
                  </Button>
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-yellow-800">
                  <strong>Seguridad:</strong> Las claves privadas solo se usan para firmar transacciones 
                  y nunca se almacenan en nuestros servidores. Usa wallets dedicadas.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pool" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pool de Liquidez Uniswap</CardTitle>
              <CardDescription>Configura tu posición de liquidez concentrada</CardDescription>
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
                        <div className="flex flex-col">
                          <span>{tier.label}</span>
                          <span className="text-xs text-muted-foreground">{tier.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Precio Inferior</Label>
                  <Input
                    type="number"
                    value={lowerPrice}
                    onChange={(e) => setLowerPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Precio Superior</Label>
                  <Input
                    type="number"
                    value={upperPrice}
                    onChange={(e) => setUpperPrice(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cantidad Token A</Label>
                  <Input
                    type="number"
                    value={amountA}
                    onChange={(e) => setAmountA(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Cantidad Token B</Label>
                  <Input
                    type="number"
                    value={amountB}
                    onChange={(e) => setAmountB(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="position" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Posición en Hyperliquid</CardTitle>
              <CardDescription>Configura tu posición de trading con apalancamiento</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Tipo de Posición</Label>
                <Select value={positionType} onValueChange={(v: 'short' | 'long') => setPositionType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="short">Short (Cobertura)</SelectItem>
                    <SelectItem value="long">Long (Especulativo)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Switch checked={isHedge} onCheckedChange={setIsHedge} />
                <Label>Es posición de cobertura (hedge)</Label>
              </div>

              <div className="space-y-4">
                <Label>Monto en USD: ${positionSize}</Label>
                <Slider
                  value={[parseFloat(positionSize) || 0]}
                  onValueChange={([v]) => setPositionSize(v.toString())}
                  min={10}
                  max={10000}
                  step={10}
                />
              </div>

              <div className="space-y-4">
                <Label>Apalancamiento: {leverage}x</Label>
                <Slider
                  value={[leverage]}
                  onValueChange={([v]) => setLeverage(v)}
                  min={1}
                  max={50}
                  step={1}
                />
              </div>

              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm">Tamaño de posición: {calculatePositionFromUsd().toFixed(4)} {selectedPair.split('-')[0]}</p>
                <p className="text-sm">Margen requerido: ${margin} USDC</p>
              </div>

              {/* Stop Loss */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Stop Loss (Opcional)</Label>
                  <Select value={stopLossType} onValueChange={(v: 'percent' | 'fixed') => setStopLossType(v)}>
                    <SelectValue />
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    placeholder={stopLossType === 'percent' ? '5' : '2100'}
                  />
                  <Select value={stopLossType} onValueChange={(v: 'percent' | 'fixed') => setStopLossType(v)}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">%</SelectItem>
                      <SelectItem value="fixed">Precio</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {stopLoss && currentPrice > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Se activará a: ${stopLossType === 'percent' 
                      ? (currentPrice * (1 + parseFloat(stopLoss) / 100)).toFixed(2)
                      : stopLoss}
                  </p>
                )}
              </div>

              {/* Take Profit */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Take Profit (Opcional)</Label>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    placeholder={takeProfitType === 'percent' ? '10' : '1600'}
                  />
                  <Select value={takeProfitType} onValueChange={(v: 'percent' | 'fixed') => setTakeProfitType(v)}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">%</SelectItem>
                      <SelectItem value="fixed">Precio</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Auto Reopen */}
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Reapertura Automática</Label>
                    <p className="text-sm text-muted-foreground">Reabrir posición después de stop loss</p>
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
                          value={reopenThreshold}
                          onChange={(e) => setReopenThreshold(e.target.value)}
                          placeholder="2"
                        />
                        <Select value={reopenThresholdType} onValueChange={(v: 'percent' | 'fixed') => setReopenThresholdType(v)}>
                          <SelectTrigger className="w-32">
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
                      <Label>Máximo de Reaperturas: {maxReopens}</Label>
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

      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={isSubmitting || !validatedWallets.uniswap || !validatedWallets.hyperliquid}
      >
        {isSubmitting ? 'Creando Estrategia...' : 'Crear Estrategia'}
      </Button>
    </form>
  );
}

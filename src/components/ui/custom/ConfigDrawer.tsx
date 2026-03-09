'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from '@/components/ui/drawer';
import { useApiKeys, validatePrivateKey, validateRpcUrl } from '@/contexts/ApiContext';
import { toast } from 'sonner';
import { 
  Settings, 
  Eye, 
  EyeOff, 
  Key, 
  Globe, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Trash2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface ConfigDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ConfigDrawer({ open, onOpenChange }: ConfigDrawerProps) {
  const { apiKeys, saveApiKeys, clearApiKeys, hasUniswapKeys, hasHyperliquidKeys } = useApiKeys();

  const [uniswapPrivateKey, setUniswapPrivateKey] = useState('');
  const [uniswapRpcUrl, setUniswapRpcUrl] = useState('https://eth-mainnet.g.alchemy.com/v2/demo');
  const [hyperliquidPrivateKey, setHyperliquidPrivateKey] = useState('');
  const [hyperliquidTestnet, setHyperliquidTestnet] = useState(true);

  const [showUniswapKey, setShowUniswapKey] = useState(false);
  const [showHyperliquidKey, setShowHyperliquidKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [errors, setErrors] = useState<{
    uniswapPrivateKey?: string;
    uniswapRpcUrl?: string;
    hyperliquidPrivateKey?: string;
  }>({});

  useEffect(() => {
    if (apiKeys) {
      setUniswapPrivateKey(apiKeys.uniswap.privateKey);
      setUniswapRpcUrl(apiKeys.uniswap.rpcUrl);
      setHyperliquidPrivateKey(apiKeys.hyperliquid.privateKey);
      setHyperliquidTestnet(apiKeys.hyperliquid.testnet);
    }
  }, [apiKeys]);

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (uniswapPrivateKey && !validatePrivateKey(uniswapPrivateKey)) {
      newErrors.uniswapPrivateKey = 'Private key inválida (debe tener 64 caracteres hexadecimales)';
    }

    if (uniswapRpcUrl && !validateRpcUrl(uniswapRpcUrl)) {
      newErrors.uniswapRpcUrl = 'URL de RPC inválida';
    }

    if (hyperliquidPrivateKey && !validatePrivateKey(hyperliquidPrivateKey)) {
      newErrors.hyperliquidPrivateKey = 'Private key inválida (debe tener 64 caracteres hexadecimales)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error('Por favor corrige los errores antes de guardar');
      return;
    }

    setIsSaving(true);
    try {
      await saveApiKeys({
        uniswap: {
          privateKey: uniswapPrivateKey,
          rpcUrl: uniswapRpcUrl,
        },
        hyperliquid: {
          privateKey: hyperliquidPrivateKey,
          testnet: hyperliquidTestnet,
        },
      });
      onOpenChange(false);
    } catch (error) {
      toast.error('Error al guardar las API keys');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = () => {
    clearApiKeys();
    setUniswapPrivateKey('');
    setUniswapRpcUrl('https://eth-mainnet.g.alchemy.com/v2/demo');
    setHyperliquidPrivateKey('');
    setHyperliquidTestnet(true);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent className="max-w-md">
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configuración de API Keys
          </DrawerTitle>
          <DrawerDescription>
            Configura tus claves privadas para Uniswap y Hyperliquid
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-6">
          <div className="flex gap-2 mb-6">
            <Badge variant={hasUniswapKeys ? 'default' : 'secondary'} className="gap-1">
              {hasUniswapKeys ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
              Uniswap
            </Badge>
            <Badge variant={hasHyperliquidKeys ? 'default' : 'secondary'} className="gap-1">
              {hasHyperliquidKeys ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
              Hyperliquid
            </Badge>
          </div>

          <Tabs defaultValue="uniswap" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="uniswap" className="gap-2">
                <Globe className="w-4 h-4" />
                Uniswap
              </TabsTrigger>
              <TabsTrigger value="hyperliquid" className="gap-2">
                <Key className="w-4 h-4" />
                Hyperliquid
              </TabsTrigger>
            </TabsList>

            <TabsContent value="uniswap" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="uniswapPrivateKey">Private Key</Label>
                <div className="relative">
                  <Input
                    id="uniswapPrivateKey"
                    type={showUniswapKey ? 'text' : 'password'}
                    placeholder="0x..."
                    value={uniswapPrivateKey}
                    onChange={(e) => setUniswapPrivateKey(e.target.value)}
                    className={errors.uniswapPrivateKey ? 'border-destructive pr-10' : 'pr-10'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowUniswapKey(!showUniswapKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showUniswapKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.uniswapPrivateKey && (
                  <p className="text-sm text-destructive">{errors.uniswapPrivateKey}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Tu private key nunca se envía al servidor, solo se almacena localmente
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="uniswapRpcUrl">RPC URL</Label>
                <Input
                  id="uniswapRpcUrl"
                  type="text"
                  placeholder="https://..."
                  value={uniswapRpcUrl}
                  onChange={(e) => setUniswapRpcUrl(e.target.value)}
                  className={errors.uniswapRpcUrl ? 'border-destructive' : ''}
                />
                {errors.uniswapRpcUrl && (
                  <p className="text-sm text-destructive">{errors.uniswapRpcUrl}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Ejemplo: https://eth-mainnet.g.alchemy.com/v2/TU_API_KEY
                </p>
              </div>
            </TabsContent>

            <TabsContent value="hyperliquid" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="hyperliquidPrivateKey">Private Key</Label>
                <div className="relative">
                  <Input
                    id="hyperliquidPrivateKey"
                    type={showHyperliquidKey ? 'text' : 'password'}
                    placeholder="0x..."
                    value={hyperliquidPrivateKey}
                    onChange={(e) => setHyperliquidPrivateKey(e.target.value)}
                    className={errors.hyperliquidPrivateKey ? 'border-destructive pr-10' : 'pr-10'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowHyperliquidKey(!showHyperliquidKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showHyperliquidKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.hyperliquidPrivateKey && (
                  <p className="text-sm text-destructive">{errors.hyperliquidPrivateKey}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Private key de tu wallet Hyperliquid
                </p>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="testnet">Usar Testnet</Label>
                  <p className="text-xs text-muted-foreground">
                    Conectar a Hyperliquid Testnet
                  </p>
                </div>
                <Switch
                  id="testnet"
                  checked={hyperliquidTestnet}
                  onCheckedChange={setHyperliquidTestnet}
                />
              </div>
            </TabsContent>
          </Tabs>

          {apiKeys?.lastUpdated && (
            <div className="mt-6 p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">
                Última actualización: {new Date(apiKeys.lastUpdated).toLocaleString()}
              </p>
              {apiKeys.uniswap.address && (
                <p className="text-xs text-muted-foreground">
                  Uniswap: {apiKeys.uniswap.address.slice(0, 6)}...{apiKeys.uniswap.address.slice(-4)}
                </p>
              )}
              {apiKeys.hyperliquid.address && (
                <p className="text-xs text-muted-foreground">
                  Hyperliquid: {apiKeys.hyperliquid.address.slice(0, 6)}...{apiKeys.hyperliquid.address.slice(-4)}
                </p>
              )}
            </div>
          )}
        </div>

        <DrawerFooter className="px-6">
          <div className="flex gap-2">
            <Button 
              onClick={handleSave} 
              disabled={isSaving}
              className="flex-1"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Guardar
                </>
              )}
            </Button>
            {(hasUniswapKeys || hasHyperliquidKeys) && (
              <Button 
                variant="outline" 
                size="icon"
                onClick={handleClear}
                title="Eliminar todas las keys"
              >
                <Trash2 className="w-4 h-4 text-destructive" />
              </Button>
            )}
          </div>
          <DrawerClose asChild>
            <Button variant="ghost" className="w-full">
              Cancelar
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

export function ConfigButton() {
  const [isOpen, setIsOpen] = useState(false);
  const { hasUniswapKeys, hasHyperliquidKeys } = useApiKeys();

  const hasAnyKeys = hasUniswapKeys || hasHyperliquidKeys;

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        onClick={() => setIsOpen(true)}
        className="relative"
        title="Configuración de API Keys"
      >
        <Settings className="w-4 h-4" />
        {hasAnyKeys && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
        )}
      </Button>
      <ConfigDrawer open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
}

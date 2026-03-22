import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import type { Strategy } from '@/types';
import { 
  Play, 
  Square, 
  Trash2, 
  Activity, 
  TrendingDown, 
  TrendingUp,
  Zap,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { fadeInUp, staggerChildren } from '@/components/ui/MotionWrapper';

interface StrategyListProps {
  strategies: Strategy[];
  onStart: (id: string) => Promise<void>;
  onStop: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  loading?: boolean;
}

function StrategyCard({
  strategy,
  onStart,
  onStop,
  onDelete,
  loading,
}: {
  strategy: Strategy;
  onStart: (id: string) => Promise<void>;
  onStop: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  loading?: boolean;
}) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const handleStart = async () => {
    setActionLoading(true);
    try {
      await onStart(strategy.id);
      toast.success('Estrategia iniciada');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStop = async () => {
    setActionLoading(true);
    try {
      await onStop(strategy.id);
      toast.success('Estrategia detenida');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    setActionLoading(true);
    try {
      await onDelete(strategy.id);
      toast.success('Estrategia eliminada');
      setShowDeleteDialog(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error');
    } finally {
      setActionLoading(false);
    }
  };

  const activePositions = strategy.positions.filter(p => p.isActive);
  const activePools = strategy.pools.filter(p => p.isActive);

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{strategy.name}</CardTitle>
            <CardDescription>
              Creada: {new Date(strategy.createdAt).toLocaleDateString()}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            {strategy.autoReopen.enabled && (
              <Badge variant="outline" className="gap-1">
                <Zap className="w-3 h-3" />
                Auto
              </Badge>
            )}
            <Badge variant={strategy.isActive ? 'default' : 'secondary'}>
              {strategy.isActive ? 'Activa' : 'Inactiva'}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-2 bg-muted rounded">
            <p className="text-xs text-muted-foreground">Pools Activos</p>
            <p className="font-bold">{activePools.length}</p>
          </div>
          <div className="p-2 bg-muted rounded">
            <p className="text-xs text-muted-foreground">Posiciones</p>
            <p className="font-bold">{activePositions.length}</p>
          </div>
          <div className="p-2 bg-muted rounded">
            <p className="text-xs text-muted-foreground">Ganancia Neta</p>
            <p className={cn('font-bold', strategy.stats.netProfit >= 0 ? 'text-green-500' : 'text-red-500')}>
              ${strategy.stats.netProfit.toFixed(2)}
            </p>
          </div>
          <div className="p-2 bg-muted rounded">
            <p className="text-xs text-muted-foreground">Win Rate</p>
            <p className="font-bold">{strategy.stats.winRate.toFixed(1)}%</p>
          </div>
        </div>

        {/* Active Positions */}
        {activePositions.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Posiciones Activas</p>
            {activePositions.map((pos) => (
              <div key={pos.id} className="flex items-center justify-between p-2 bg-muted rounded text-sm">
                <div className="flex items-center gap-2">
                  {pos.type === 'short' ? (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  ) : (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  )}
                  <span>{pos.type === 'short' ? 'Short' : 'Long'} {pos.pair}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span>{pos.leverage}x</span>
                  {pos.pnl !== undefined && (
                    <span className={cn(pos.pnl >= 0 ? 'text-green-500' : 'text-red-500')}>
                      {pos.pnl >= 0 ? '+' : ''}${pos.pnl.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          {strategy.isActive ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleStop}
              disabled={actionLoading || loading}
              className="flex-1"
            >
              <Square className="w-4 h-4 mr-2" />
              Detener
            </Button>
          ) : (
            <Button
              variant="default"
              size="sm"
              onClick={handleStart}
              disabled={actionLoading || loading}
              className="flex-1"
            >
              <Play className="w-4 h-4 mr-2" />
              Iniciar
            </Button>
          )}
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowDeleteDialog(true)}
            disabled={actionLoading || loading}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Estrategia</DialogTitle>
            <DialogDescription>
              ¿Eliminar &quot;{strategy.name}&quot;? Esta acción no se puede deshacer.
              {strategy.isActive && (
                <div className="flex items-center gap-2 mt-2 p-2 bg-yellow-50 rounded text-yellow-800">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm">La estrategia se detendrá.</span>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={actionLoading}>
              {actionLoading ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
    </motion.div>
  );
}

export function StrategyList({
  strategies,
  onStart,
  onStop,
  onDelete,
  loading,
}: StrategyListProps) {
  if (strategies.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
            <Activity className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h3 className="text-lg font-medium">Sin Estrategias</h3>
            <p className="text-sm text-muted-foreground">
              Crea tu primera estrategia para comenzar
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <motion.div 
      className="grid gap-4 md:grid-cols-2"
      variants={staggerChildren}
      initial="hidden"
      animate="visible"
    >
      {strategies.map((strategy) => (
        <motion.div key={strategy.id} variants={fadeInUp}>
          <StrategyCard
            strategy={strategy}
            onStart={onStart}
            onStop={onStop}
            onDelete={onDelete}
            loading={loading}
          />
        </motion.div>
      ))}
    </motion.div>
  );
}

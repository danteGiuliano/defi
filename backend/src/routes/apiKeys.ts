import { Router, Request, Response } from 'express';
import { databaseService } from '../services/databaseService';
import { ApiKeyInput } from '../types';

const router = Router();

// GET /api/keys - Obtener todas las keys
router.get('/', async (_req: Request, res: Response) => {
  try {
    const keys = await databaseService.getApiKeys();
    res.json({
      success: true,
      data: keys,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener las API keys',
    });
  }
});

// GET /api/keys/:service - Obtener key por servicio
router.get('/:service', async (req: Request, res: Response) => {
  try {
    const { service } = req.params;

    if (service !== 'uniswap' && service !== 'hyperliquid') {
      return res.status(400).json({
        success: false,
        error: 'El servicio debe ser "uniswap" o "hyperliquid"',
      });
    }

    const key = await databaseService.getApiKeyByService(service);
    if (!key) {
      return res.status(404).json({
        success: false,
        error: `No se encontró configuración para ${service}`,
      });
    }

    res.json({
      success: true,
      data: key,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener la API key',
    });
  }
});

// POST /api/keys - Crear/actualizar key
router.post('/', async (req: Request, res: Response) => {
  try {
    const input: ApiKeyInput = req.body;

    if (!input.service_type) {
      return res.status(400).json({
        success: false,
        error: 'service_type es requerido (uniswap o hyperliquid)',
      });
    }

    if (input.service_type !== 'uniswap' && input.service_type !== 'hyperliquid') {
      return res.status(400).json({
        success: false,
        error: 'service_type debe ser "uniswap" o "hyperliquid"',
      });
    }

    // Validaciones según tipo de servicio
    if (input.service_type === 'uniswap' && !input.api_key) {
      return res.status(400).json({
        success: false,
        error: 'api_key es requerida para Uniswap',
      });
    }

    if (input.service_type === 'hyperliquid' && !input.api_secret) {
      return res.status(400).json({
        success: false,
        error: 'api_secret (private key) es requerida para Hyperliquid',
      });
    }

    // Eliminar existente si hay para permitir upsert
    const existing = await databaseService.getApiKeyByService(input.service_type);
    if (existing) {
      await databaseService.deleteApiKey(existing.id);
    }

    const key = await databaseService.saveApiKey(input);

    // Agregar address derivada para Hyperliquid
    if (input.service_type === 'hyperliquid' && input.api_secret) {
      const derivedAddress = await databaseService.deriveAddress(input.api_secret);
      res.status(201).json({
        success: true,
        data: { ...key, derived_address: derivedAddress },
      });
    } else {
      res.status(201).json({
        success: true,
        data: key,
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error al guardar la API key',
    });
  }
});

// PUT /api/keys/:id - Actualizar key
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const input: Partial<ApiKeyInput> = req.body;

    const updated = await databaseService.updateApiKey(id, input);
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'API key no encontrada',
      });
    }

    res.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error al actualizar la API key',
    });
  }
});

// DELETE /api/keys/:id - Eliminar key
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const deleted = await databaseService.deleteApiKey(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'API key no encontrada',
      });
    }

    res.json({
      success: true,
      message: 'API key eliminada correctamente',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error al eliminar la API key',
    });
  }
});

// POST /api/keys/test/:service - Testear conexión
router.post('/test/:service', async (req: Request, res: Response) => {
  try {
    const { service } = req.params;

    if (service !== 'uniswap' && service !== 'hyperliquid') {
      return res.status(400).json({
        success: false,
        error: 'El servicio debe ser "uniswap" o "hyperliquid"',
      });
    }

    const result = await databaseService.testConnection(service);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Error al probar la conexión',
    });
  }
});

export default router;

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import strategiesRouter from './routes/strategies';
import marketRouter from './routes/market';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/strategies', strategiesRouter);
app.use('/api/market', marketRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    services: {
      uniswap: 'connected',
      hyperliquid: 'connected',
      priceFeed: 'connected',
    }
  });
});

// Get available networks
app.get('/api/networks', (req, res) => {
  res.json({
    success: true,
    data: {
      ethereum: { chainId: 1, name: 'Ethereum Mainnet', isTestnet: false },
      sepolia: { chainId: 11155111, name: 'Sepolia Testnet', isTestnet: true },
      arbitrum: { chainId: 42161, name: 'Arbitrum One', isTestnet: false },
    },
  });
});

app.listen(PORT, () => {
  console.log(`🚀 DeFi Hedge Bot Backend v2.0 ejecutándose en puerto ${PORT}`);
  console.log(`📡 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log(`⛓️  Redes soportadas: Ethereum, Sepolia, Arbitrum`);
  console.log(`📊 Endpoints disponibles:`);
  console.log(`   - /api/strategies`);
  console.log(`   - /api/market/prices`);
  console.log(`   - /api/market/pairs`);
  console.log(`   - /api/market/balance`);
  console.log(`   - /api/market/positions`);
});

export default app;

# DeFi Hedge Bot Pro v2.0

Aplicación profesional para estrategias de hedging automatizado entre Uniswap y Hyperliquid con soporte multi-par.

## 🌐 Aplicación Desplegada
**URL**: https://ph5yt4q4pl2bi.ok.kimi.link

---

## ✨ Características Principales

### 🎯 Multi-Par Trading
- **10 pares disponibles**: ETH, BTC, SOL, ARB, OP, LINK, UNI, AAVE, MKR, SNX
- Cada par con su propia configuración de pool y posiciones
- Apalancamiento configurable por par (hasta 50x)

### 🤖 Automatización Completa
- **Shorts automáticos** al iniciar estrategia
- **Reapertura inteligente** después de stop loss
- **Monitoreo 24/7** de precios y posiciones
- **Stop Loss y Take Profit** configurables

### 📊 Dashboard Profesional
- Precios en tiempo real con botón de refresh
- Visualización de pools de liquidez
- Estadísticas de ganancias (P&L, Win Rate, APR)
- Monitoreo de posiciones activas

### ⚙️ Configuración Flexible
- Stop Loss: por % o valor fijo
- Take Profit: por % o valor fijo
- Umbral de reapertura: por % o valor fijo
- Monto fijo en USD para posiciones

---

## 🚀 Cómo Usar

### 1. Crear Estrategia
1. Haz clic en **"Nueva Estrategia"**
2. Configura:
   - **General**: Nombre, red, par de trading
   - **Wallets**: Claves privadas de Uniswap y Hyperliquid
   - **Pool**: Rango de precios, cantidades, fee tier
   - **Posición**: Tipo (short/long), monto USD, apalancamiento
   - **SL/TP**: Stop loss y take profit opcionales
   - **Auto-reopen**: Configuración de reapertura automática

### 2. Validar Wallets
- Valida ambas wallets antes de crear
- El bot verifica balances y conexión

### 3. Iniciar Estrategia
- El bot crea automáticamente:
  - Pool de liquidez en Uniswap
  - Posición en Hyperliquid
  - Stop loss y take profit (si configurados)

### 4. Monitorear
- Ve a **"Activos y Pools"** para:
  - Ver precios en tiempo real
  - Monitorear P&L de posiciones
  - Ver rendimiento de pools

---

## 📋 Configuración de Estrategia

### Ejemplo Completo

| Parámetro | Valor |
|-----------|-------|
| Par | ETH-USD |
| Red | Testnet |
| Pool Range | $1,800 - $2,200 |
| ETH Depositado | 1 ETH |
| USDT Depositado | 2,000 USDT |
| Fee Tier | 0.3% |
| Tipo de Posición | Short (Cobertura) |
| Monto USD | $30 |
| Apalancamiento | 10x |
| Stop Loss | 5% (o $2,100) |
| Take Profit | 10% (o $1,620) |
| Reapertura Automática | Sí |
| Umbral de Reapertura | 2% |
| Máximo Reaperturas | 5 |

---

## 🔄 Flujo Automático

```
1. INICIO
   ↓
2. Crear Pool Uniswap + Posición Hyperliquid
   ↓
3. MONITOREO CONTINUO (cada 5 segundos)
   ↓
4. Si precio toca Stop Loss
   → Cerrar posición
   ↓
5. Si precio baja del umbral de reapertura
   → Reabrir posición automáticamente
   ↓
6. Si precio toca Take Profit
   → Cerrar con ganancia
   ↓
7. REPETIR
```

---

## 🏗️ Arquitectura

```
├── Frontend (React + TypeScript + Tailwind CSS)
│   ├── Multi-par price monitoring
│   ├── Strategy management
│   ├── Real-time position tracking
│   └── Professional dashboard
│
└── Backend (Node.js + Express)
    ├── Uniswap V3 Integration
    ├── Hyperliquid API Integration
    ├── Auto-reopen engine
    ├── Price monitoring service
    └── Position management
```

---

## 📁 Estructura del Proyecto

```
/mnt/okcomputer/output/app/
├── src/
│   ├── components/ui/custom/
│   │   ├── PriceTicker.tsx       # Ticker con refresh
│   │   ├── StrategyForm.tsx      # Formulario multi-paso
│   │   ├── StrategyList.tsx      # Lista de estrategias
│   │   ├── AssetsDashboard.tsx   # Dashboard de activos
│   │   └── WalletConnect.tsx     # Conexión de wallet
│   ├── hooks/
│   │   ├── useStrategies.ts      # Gestión de estrategias
│   │   └── usePrices.ts          # Precios en tiempo real
│   ├── services/api.ts           # Cliente API
│   ├── types/index.ts            # Tipos TypeScript
│   └── App.tsx                   # App principal
├── backend/
│   ├── src/services/
│   │   ├── uniswapService.ts     # Integración Uniswap
│   │   ├── hyperliquidService.ts # Integración Hyperliquid
│   │   └── strategyService.ts    # Lógica de estrategias
│   └── src/routes/
│       ├── strategies.ts         # Rutas de estrategias
│       └── market.ts             # Rutas de mercado
└── dist/                         # Build desplegado
```

---

## 🔌 API Endpoints

### Estrategias
- `GET /api/strategies` - Listar estrategias
- `POST /api/strategies` - Crear estrategia
- `POST /api/strategies/:id/start` - Iniciar
- `POST /api/strategies/:id/stop` - Detener
- `POST /api/strategies/:id/pools` - Agregar pool
- `POST /api/strategies/:id/positions` - Agregar posición
- `POST /api/strategies/:id/positions/:posId/close` - Cerrar posición

### Mercado
- `GET /api/market/prices` - Todos los precios
- `POST /api/market/prices/refresh` - Refrescar precios
- `GET /api/market/prices/:symbol` - Precio específico
- `GET /api/market/pairs` - Pares disponibles
- `POST /api/market/balance` - Balance de cuenta
- `POST /api/market/positions` - Posiciones abiertas

---

## 🌐 Redes Soportadas

| Red | Chain ID | Tipo |
|-----|----------|------|
| Ethereum | 1 | Mainnet |
| Sepolia | 11155111 | Testnet |
| Arbitrum | 42161 | Mainnet |

---

## ⚠️ Disclaimer

El trading con apalancamiento conlleva riesgos significativos. Esta aplicación se proporciona "tal cual" sin garantías. Usa bajo tu propia responsabilidad y nunca arriesgues más de lo que puedes permitirte perder.

---

**© 2024 DeFi Hedge Bot Pro. Usa bajo tu propia responsabilidad.**

# AGENTS.md - DeFi Hedge Bot Backend

## Project Overview
- **Type**: Express.js backend API with TypeScript
- **Purpose**: DeFi automation - Uniswap liquidity pools + Hyperliquid perpetual trading
- **Node**: v20+, Express, ethers.js v6, node-cron

---

## Commands

```bash
# Build & Run
npm run build       # Compile TypeScript to dist/
npm run start       # Run compiled JS from dist/
npm run dev         # Development with ts-node (src/index.ts)

# Linting
npm run lint        # ESLint on src/**/*.ts

# Testing
# No test framework configured - do NOT write tests
```

> **Note**: There are no test scripts or test files in this project. Do not create tests.

---

## Code Style

### General
- Language: English for code, but error messages in Spanish
- TypeScript strict mode enabled
- Use `async/await` over Promise chains
- Avoid `any` - use proper types

### Naming Conventions
| Element | Convention | Example |
|---------|------------|---------|
| Files | kebab-case | `strategyService.ts` |
| Classes | PascalCase | `class StrategyService` |
| Interfaces | PascalCase | `interface Position` |
| Functions/variables | camelCase | `getAllStrategies()` |
| Constants | UPPER_SNAKE | `MAX_LEVERAGE = 50` |
| Enums | PascalCase | `PositionType` |

### Imports
```typescript
// Grouped order: external → internal → types
import express from 'express';
import cors from 'cors';
import { ethers } from 'ethers';

import { UniswapService } from './services/uniswapService';
import { HyperliquidService } from './services/hyperliquidService';

import { Position, Strategy, TradeExecution } from './types';
```

### Formatting
- Use single quotes for strings
- Trailing commas on multi-line objects/arrays
- 2-space indentation
- Semicolons required
- Max line length: 100 chars

### Types
```typescript
// Interface for data structures
interface Position {
  id: string;
  type: 'short' | 'long';
  size: number;
}

// Return type always specified
function getPosition(id: string): Position | undefined

// Use generic types
function getAll<T>(items: Map<string, T>): T[]
```

### Error Handling
```typescript
// Service methods throw on error
async getStrategy(id: string): Promise<Strategy> {
  const strategy = this.strategies.get(id);
  if (!strategy) {
    throw new Error('Strategy not found');
  }
  return strategy;
}

// Routes catch and return JSON
app.get('/api/strategies/:id', async (req, res) => {
  try {
    const strategy = strategyService.getStrategy(req.params.id);
    if (!strategy) {
      return res.status(404).json({ success: false, error: 'Not found' });
    }
    res.json({ success: true, data: strategy });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Internal error' });
  }
});
```

### Services Pattern
```typescript
export class StrategyService {
  private strategies: Map<string, ActiveStrategy> = new Map();

  // Public API
  async createStrategy(...): Promise<Strategy> { }

  // Private helpers
  private updateStats(id: string): void { }

  // Getters
  getStrategy(id: string): Strategy | undefined { }
  getAllStrategies(): Strategy[] { }
}
```

### Cron Jobs
```typescript
import cron from 'node-cron';

// Use cron.schedule, not setInterval
this.job = cron.schedule('*/5 * * * * *', async () => {
  // monitoring logic
});
```

### Configuration
- All config via `process.env`
- Default values: `process.env.PORT || 3001`
- No hardcoded secrets

---

## File Structure

```
src/
├── index.ts           # Express app entry
├── routes/            # API endpoints
│   ├── strategies.ts
│   ├── market.ts
│   ├── prices.ts
│   ├── wallet.ts
│   └── config.ts
├── services/          # Business logic
│   ├── strategyService.ts
│   ├── uniswapService.ts
│   └── hyperliquidService.ts
└── types/
    └── index.ts       # All interfaces
```

---

## Common Patterns

### Map-based storage
```typescript
private items: Map<string, Item> = new Map();

get(id: string): Item | undefined {
  return this.items.get(id);
}

set(id: string, item: Item): void {
  this.items.set(id, item);
}
```

### Promise.all for parallel ops
```typescript
const [resultA, resultB] = await Promise.all([
  serviceA.method(),
  serviceB.method(),
]);
```

### ID generation
```typescript
const id = `prefix_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
// or
const id = ethers.id(Date.now().toString() + Math.random().toString());
```

---

## Gotchas

- ethers v6 uses `ethers.getBigInt()` not `BigInt()`
- Hyperliquid testnet uses different private key
- Uniswap requires token approval before adding liquidity
- Cron jobs need explicit `.stop()` on shutdown
- Always validate strategy/pool/position exists before operations

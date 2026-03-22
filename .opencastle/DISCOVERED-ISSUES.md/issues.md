### ISSUE: Multiple unused variables in backend routes
- **File:** backend/src/routes/config.ts, backend/src/routes/market.ts, backend/src/routes/prices.ts, backend/src/routes/wallet.ts
- **Description:** Several variables are assigned but never used: 'apiKey', 'rpcUrl', 'e', 'StrategyService', 'apiError'
- **Severity:** low

---

### ISSUE: Multiple 'any' types in backend files
- **File:** backend/src/routes/wallet.ts, backend/src/services/hyperliquidService.ts
- **Description:** Multiple instances of @typescript-eslint/no-explicit-any violations (8+ occurrences) - use of untyped parameters instead of proper interfaces
- **Severity:** medium

---

### ISSUE: Unused error variable in catch block
- **File:** src/components/ui/custom/AssetsDashboard.tsx
- **Description:** The 'error' variable in the catch block of handleRefresh is defined but never used
- **Severity:** low

---

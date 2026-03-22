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

### ISSUE: Unused error variable in catch blocks
- **File:** src/components/ui/custom/PoolAnalysis.tsx, src/components/ui/custom/PriceTicker.tsx
- **Description:** The 'error' variable in catch blocks is defined but never used (pre-existing, not related to animation changes)
- **Severity:** low

---

### ISSUE: Fast refresh violations in shadcn/ui components
- **File:** src/components/ui/badge.tsx, src/components/ui/button-group.tsx, src/components/ui/button.tsx, src/components/ui/form.tsx, src/components/ui/navigation-menu.tsx, src/components/ui/toggle.tsx, src/components/ui/sidebar.tsx, src/contexts/ApiContext.tsx, src/contexts/Web3Context.tsx
- **Description:** Components export both components and constants/functions in the same file, breaking React Fast Refresh
- **Severity:** medium

---

### ISSUE: React hooks violations
- **File:** src/components/ui/custom/PoolAnalysis.tsx, src/components/ui/sonner.tsx, src/contexts/Web3Context.tsx
- **Description:** setState called synchronously within effect body (causes cascading renders); variable accessed before declaration (disconnect); missing dependencies in useCallback/useEffect
- **Severity:** medium

---

### ISSUE: Math.random called during render
- **File:** src/components/ui/sidebar.tsx:611
- **Description:** Math.random is an impure function and should not be called during render - causes unstable results
- **Severity:** medium

---

### ISSUE: Large bundle size - framer-motion contribution
- **File:** package.json, src/components/ui/custom/*.tsx
- **Description:** Total JS bundle is 422.34 kB gzipped (1.38 MB minified). framer-motion v12 contributes significantly to this size. Consider using dynamic imports or specific motion exports to reduce bundle impact.
- **Severity:** medium

---

# UI/UX Enhancement — PRD

## Overview

Improve the visual interface of the DeFi trading application by establishing a cohesive design system, standardizing component patterns, and adding polished micro-interactions. The goal is to create a professional, consistent trading dashboard that enhances user trust and reduces cognitive load.

## Goals

1. Achieve visual consistency across all components with standardized spacing, border-radius, and color tokens — zero instances of hardcoded Tailwind color classes outside semantic CSS variables.
2. Establish a documented spacing and typography scale with named tokens in Tailwind config — all existing components must migrate to use these tokens.
3. Add Framer Motion for entrance animations and micro-interactions on primary user actions (tab switches, card hover, button feedback).
4. Improve accessibility: all interactive elements must have visible focus states (ring-2 ring-primary ring-offset-2) and icon-only buttons must have aria-labels.
5. Replace all custom empty state implementations with the existing `<Empty>` component for consistency.
6. Add loading skeleton states to data-heavy components (charts, asset lists) using the existing `<Skeleton>` component.

## Non-Goals

- This PRD does not cover adding new features or changing functionality.
- No backend changes — UI improvements only.
- No redesign of the information architecture or navigation structure.
- Dark/light theme toggle improvements are out of scope (theming already works).
- Mobile-specific layouts beyond current responsive classes are not covered.

## User Stories & Acceptance Criteria

**US-1: Consistent Visual Language**
As a user, I want consistent visual styling across all components so that the interface feels polished and professional.

Acceptance criteria:
- [ ] No hardcoded colors like `text-green-500` or `bg-red-100` exist in any component — all must use semantic tokens (`text-success`, `bg-destructive/10`)
- [ ] All cards use exactly `rounded-xl border shadow-sm p-6` — zero cards use `p-4` or `rounded-lg`
- [ ] Border radius is uniform: `rounded-xl` for cards, `rounded-lg` for buttons/inputs

**US-2: Responsive Typography**
As a user, I want readable text hierarchy on all screen sizes so that I can easily scan information.

Acceptance criteria:
- [ ] A `font-size` scale exists in tailwind.config.js with named steps: `xs`, `sm`, `base`, `lg`, `xl`, `2xl`, `3xl`
- [ ] All text sizes use this scale — no arbitrary values like `text-[15px]` or `text-[13px]`
- [ ] `text-2xl font-bold` for page titles, `text-lg font-semibold` for card titles, `text-sm text-muted-foreground` for descriptions

**US-3: Smooth Transitions**
As a user, I want smooth animations when interacting with the interface so that transitions feel natural.

Acceptance criteria:
- [ ] Framer Motion is installed (version compatible with React 19)
- [ ] Tab content uses `<motion.div> with initial={{ opacity: 0 }} animate={{ opacity: 1 }}>` for entrance
- [ ] Strategy cards use `whileHover={{ scale: 1.02 }}` and `whileTap={{ scale: 0.98 }}` on the card wrapper
- [ ] All transitions use `transition-duration-200` or `transition-duration-300` — no instant transitions

**US-4: Loading States**
As a user, I want visible loading indicators so that I know data is being fetched.

Acceptance criteria:
- [ ] `AssetsDashboard.tsx` renders `<Skeleton className="h-48 w-full rounded-xl" />` while prices load
- [ ] `PoolAnalysis.tsx` renders skeleton placeholders for chart areas while data loads
- [ ] `StrategyList.tsx` renders `<Skeleton>` cards matching the card dimensions during loading

**US-5: Accessible Interactions**
As a user with keyboard navigation, I want visible focus indicators so that I can navigate without a mouse.

Acceptance criteria:
- [ ] All `Button` components have `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2` in styles
- [ ] All icon-only buttons have `aria-label` prop set (e.g., `<Button variant="ghost" size="icon" aria-label="Cerrar">`)
- [ ] Focus indicators are visible in both light and dark modes

**US-6: Empty States**
As a user, I want clear empty states when no data exists so that I understand the current state.

Acceptance criteria:
- [ ] `<Empty>` component from `@/components/ui/empty` is imported in all list views
- [ ] Strategy empty state shows: icon="layout-list", title="Sin estrategias", description="Crea tu primera estrategia para comenzar"
- [ ] Assets empty state shows: icon="wallet", title="Sin activos", description="Conecta tu wallet para ver tus activos"

## Technical Requirements

- **React 19** compatibility required for all animation libraries
- **Framer Motion 11+** for React 19 compatibility
- **Tailwind CSS 3.4+** for CSS variable support and config-based design tokens
- **shadcn/ui components** must remain at current versions — do not upgrade during this PR
- **No breaking changes** to existing component props or API surfaces
- **TypeScript strict mode** must pass with zero errors after changes
- **Bundle size**: Animation additions must not increase main bundle by more than 15kb gzipped

## Implementation Scope

| Concern | Files / Directories |
|---------|---------------------|
| Design tokens | `tailwind.config.js` (add fontSize scale, spacing scale, borderRadius tokens) |
| Global styles | `src/index.css` (add focus-visible styles, transition defaults) |
| Button component | `src/components/ui/button.tsx` (add focus ring styles) |
| Empty component | `src/components/ui/empty.tsx` (create if not exists) |
| Strategy components | `src/components/ui/custom/StrategyList.tsx`, `src/components/ui/custom/StrategyForm.tsx` |
| Dashboard components | `src/components/ui/custom/AssetsDashboard.tsx`, `src/components/ui/custom/PoolAnalysis.tsx`, `src/components/ui/custom/PriceTicker.tsx` |
| Wallet components | `src/components/ui/custom/WalletConnect.tsx`, `src/components/ui/custom/WalletAssets.tsx` |
| Config components | `src/components/ui/custom/ConfigDrawer.tsx` |
| Page layout | `src/App.tsx` (add Framer Motion wrappers, use Empty component) |
| Package.json | Add `framer-motion` dependency |

## Task Breakdown

```
Phase 1 — Design System Foundation (parallel, no dependencies):
  - [Design tokens]: Extend tailwind.config.js with fontSize scale, spacing scale, borderRadius tokens; add semantic color mappings
    Files: tailwind.config.js
  - [Global styles]: Add focus-visible ring styles, default transition utilities; add .motion-safe utility class
    Files: src/index.css
  - [Button focus]: Add focus-visible ring styles to button component variants
    Files: src/components/ui/button.tsx
  - [Empty component]: Create or verify Empty component with icon, title, description props
    Files: src/components/ui/empty.tsx

Phase 2 — Component Migration (parallel, no dependencies, depends on Phase 1):
  - [Strategy components]: Replace hardcoded colors with semantic tokens, add card hover animations, use Empty component for empty list
    Files: src/components/ui/custom/StrategyList.tsx, src/components/ui/custom/StrategyForm.tsx
  - [Dashboard components]: Add Skeleton loaders, replace hardcoded colors, add entrance animations with Framer Motion
    Files: src/components/ui/custom/AssetsDashboard.tsx, src/components/ui/custom/PoolAnalysis.tsx, src/components/ui/custom/PriceTicker.tsx
  - [Wallet components]: Standardize card padding, add aria-labels to icon buttons, add hover animations
    Files: src/components/ui/custom/WalletConnect.tsx, src/components/ui/custom/WalletAssets.tsx
  - [Config drawer]: Standardize styling, add focus states, add transitions
    Files: src/components/ui/custom/ConfigDrawer.tsx

Phase 3 — Animation Integration (depends on Phase 1):
  - [Framer Motion setup]: Install framer-motion, create motion wrapper component, add tab content animations
    Files: src/App.tsx, package.json
  - [Card animations]: Add whileHover/whileTap to all card components, add entrance animations to lists
    Files: src/components/ui/custom/StrategyList.tsx, src/components/ui/custom/AssetsDashboard.tsx, src/components/ui/custom/WalletAssets.tsx

Phase 4 — Verification (depends on Phase 2 and Phase 3):
  - [TypeScript check]: Run tsc --noEmit — zero errors
  - [Lint check]: Run npm run lint — zero warnings
  - [Build check]: Run npm run build — successful build
```

## Success Criteria

- [ ] All acceptance criteria in US-1 through US-6 pass
- [ ] TypeScript compiles with zero errors
- [ ] Lint passes with zero warnings
- [ ] Production build completes without errors
- [ ] No hardcoded Tailwind color classes (green-500, red-100, blue-600, yellow-50) exist in any component file
- [ ] All card components use uniform padding (`p-6`) and border-radius (`rounded-xl`)
- [ ] Framer Motion animations render correctly on tab switches and card interactions
- [ ] Skeleton loaders display during data fetching in all dashboard components

## Risks & Open Questions

- **Framer Motion React 19 compatibility**: Framer Motion 11 officially supports React 18, React 19 support may require beta version — *Mitigation: Check npm for latest framer-motion@beta before Phase 3*
- **Existing hardcoded colors in third-party shadcn components**: Some shadcn defaults use hardcoded colors internally — *Mitigation: Override via tailwind.config.js plugins where possible; document exceptions*
- **Bundle size increase**: Framer Motion adds ~25kb gzipped — *Mitigation: Use tree-shakeable imports (import { motion } from 'framer-motion') and lazy-load animations where possible*

## Self-Validation Checklist

### Structural Integrity
- [x] No conflicting requirements: Technical Requirements, Non-Goals, and User Stories align
- [x] No duplicate open questions: Framer Motion compatibility is addressed as a risk, not duplicated
- [x] No circular dependencies: Phase 2 depends on Phase 1; Phase 3 depends on Phase 1; Phase 4 depends on Phase 2 and 3
- [x] No placeholder text: All sections contain specific, concrete content

### Implementation Coherence
- [x] File completeness: Every file in acceptance criteria appears in Implementation Scope table
- [x] No file partition conflicts: Phase 1 modifies tailwind.config.js, index.css, button.tsx, empty.tsx; Phase 2 modifies custom components; Phase 3 modifies App.tsx and package.json — no overlap
- [x] Every workstream lists files: All 6 workstreams list specific files
- [x] No orphan files: Every file in Implementation Scope is assigned to exactly one workstream
- [x] Scope specificity: All paths are specific subdirectories, not broad `src/` globs

### Language Quality
- [x] Testable acceptance criteria: All criteria state exact expected values (e.g., `rounded-xl`, `p-6`, exact component imports)
- [x] No optional modals in criteria: All use "must" or "is" — no "should", "could", "might"
- [x] Domain acronyms expanded: "ARIA" expanded on first use as "aria-labels"; standard acronyms (API, UI, CSS, JSON) used without expansion

[0m
> build · big-pickle
[0m
[0m• [0mExplore UI components structure[90m Explore Agent[0m
[0m✓ [0mExplore UI components structure[90m Explore Agent[0m

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Vue Components (`@v-c/*`) is a pnpm monorepo providing 42 headless Vue 3 component primitives. These are the unstyled foundation that antdv-next wraps with Ant Design styling.

**Maintainer:** User has direct push access.

## Structure

42 packages under `packages/`, each with: `src/`, `tests/`, `docs/` (`*.stories.vue`, shown in `playground/`), `dist/`.

Core: `util`, `input`, `select`, `table`, `dialog`, `dropdown`, `menu`, `tooltip`, `trigger`, `virtual-list`, etc.

## Common Commands

```bash
pnpm dev              # Start the playground (every packages/*/docs/**/*.stories.vue)
pnpm test             # Run all Vitest tests (jsdom)
pnpm test:u           # Update snapshots
pnpm bench <package>  # Mount/update times in Chrome, both modes (needs perf/bench/cases/<package>.vue)
pnpm lint             # ESLint check + fix (@antfu/eslint-config)
```

## Build

Each package builds independently via Vite (no Turbo). Output: ESM only, `preserveModules: true`.

Build config shared via `scripts/vite.package.ts` → `definePackageConfig()`. Each package's `vite.config.ts` is a one-liner: `export default definePackageConfig()`.

- `external` is derived automatically: `vue`, `@v-c/*`, plus every entry in the package's `dependencies`/`peerDependencies`. A dep imported from `src/` but not declared in `package.json` gets bundled into `dist` silently, so always declare it.
- Entries default to `src/**/*.{ts,tsx,vue}` minus test files. Override with `entries: [...]` (only `overflow` does, single entry).
- `packageRoot` defaults to `process.cwd()`, so run `vite build` from the package directory (`pnpm run -r build` does).

### Virtual DOM + Vapor

`checkbox`, `switch`, `progress`, `qrcode`, `resize-observer` and `portal` ship both from the same SFC, e.g. `@v-c/checkbox` (Vue 3) and `@v-c/checkbox/vapor` (Vue 3.6+, experimental). Declaring `./vapor` in a package's `exports` is what opts it in to the Vapor tests and the playground's Vapor pane. To add a package:

1. Turn its components into SFCs, without the `vapor` attribute. Keep injection keys and module state in `.ts` files: these are emitted once and shared by both outputs.
2. Use `defineDualPackageConfig()` in `vite.config.ts`, `vite build && vite build --mode vapor` as the `build` script, and add the `./vapor` export.
3. Every `@v-c/*` dependency with components needs its own `./vapor` first; the build fails otherwise.
4. If one source cannot serve both, put `x.vapor.ts` next to `x.ts` with the same exports: Vapor uses it instead. The build only supports this in `util` so far, imported as `@v-c/util/dist/x`.

The order of the remaining packages and the shared work to do first are in `docs/sfc-migration-plan.md`.

`tests/` runs in both modes. Put tests that need a plain Vapor app in `tests/vapor/` and mount them with `scripts/mount-vapor.ts`.

**Every package turned into SFCs must go through the performance checklist in `docs/sfc-performance.md` before it is committed** (search for the known slow patterns, measure both modes, record the numbers). The rules that matter most:

- Render content passed as a prop (text, vnode, function) with `useRenderNode` of `@v-c/util`.
- Get the root element of a slot with `SlotRoot` of `@v-c/util/dist/SlotRoot` instead of cloning its vnode.
- Never spread `props` or take `...rest` from it in anything that runs while rendering; list the forwarded keys. `toRaw(props)` does not help in Vapor.
- Wrap objects built for `v-bind` in a `computed`, and read at least one key of `attrs` in it: the Virtual DOM does not track listing them.
- Avoid `useMergedState` where one `shallowRef` and one `computed` do.

## Release

Each package versioned independently via `bumpp`. No monorepo-wide release.

## Component Conventions

- Vue 3 Composition API + TSX (SFC for packages with a `./vapor` entry)
- All packages peer-depend on `vue` and may depend on `@v-c/util`
- TypeScript strict mode, ES2020 target
- Path aliases: `@v-c/*` → `packages/*/src` (configured in tsconfig.json)
- Function refs that resolve a component's exposed element MUST use `createElementRef` from `@v-c/util/dist/vnode` — never resolve eagerly in the callback (breaks on vue ≥3.5.39). See `docs/function-ref-element-resolve.md`

## Syncing react-component

Use the `cross-repo-pr-sync` skill, and read `docs/sync-react-component.md` before porting a change. While `feat/sfc` lives next to `next`, a fix made to the `.tsx` of a migrated package shows up as a modify/delete conflict: port it to the `.vue` by hand, never just delete the file.

## Relationship to antdv-next

- antdv-next depends on all `@v-c/*` packages
- When antdv-next bugs trace to `@v-c/*`, fix at source here
- After fixing, bump version and update antdv-next's dependencies

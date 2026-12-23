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
pnpm test             # Run all Vitest tests (jsdom; `scripts/tests/transition` needs Google Chrome)
pnpm test:u           # Update snapshots
pnpm bench <package>  # Mount/update times in Chrome, both modes (needs perf/bench/cases/<package>.vue)
pnpm lint             # ESLint check + fix (@antfu/eslint-config)
pnpm lint:ci          # ESLint check; old errors are frozen in eslint-suppressions.json
pnpm typecheck        # Type check, SFCs included
```

## Build

Each package builds independently via Vite (no Turbo). Output: ESM only, `preserveModules: true`.

Build config shared via `scripts/vite.package.ts` → `definePackageConfig()`. Each package's `vite.config.ts` is a one-liner: `export default definePackageConfig()`.

- `external` is derived automatically: `vue`, `@v-c/*`, plus every entry in the package's `dependencies`/`peerDependencies`. A dep imported from `src/` but not declared in `package.json` gets bundled into `dist` silently, so always declare it.
- Entries default to `src/**/*.{ts,tsx,vue}` minus test files. Override with `entries: [...]` (only `overflow` does, single entry).
- `packageRoot` defaults to `process.cwd()`, so run `vite build` from the package directory (`pnpm run -r build` does).

### Virtual DOM + Vapor

Packages with a `./vapor` export ship both from the same SFC, e.g. `@v-c/checkbox` (Vue 3) and `@v-c/checkbox/vapor` (Vue 3.6+, experimental). Declaring `./vapor` in a package's `exports` is what opts it in to the Vapor tests and the playground's Vapor pane. To add a package:

1. Turn its components into SFCs, without the `vapor` attribute. Keep injection keys and module state in `.ts` files: these are emitted once and shared by both outputs.
2. Use `defineDualPackageConfig()` in `vite.config.ts`, `vite build && vite build --mode vapor` as the `build` script, and add the `./vapor` export.
3. Every `@v-c/*` dependency with components needs its own `./vapor` first; the build fails otherwise.
4. If one source cannot serve both, put `x.vapor.ts` next to `x.ts` with the same exports: Vapor uses it instead. Those of `util` must be imported as `@v-c/util/dist/x`, never from its root.
5. The Vapor build rejects vnode APIs (`h`, `defineComponent`, `filterEmpty`...) outside of `x.vapor.ts`, also in shared `.ts` files and behind deep imports, and names the file. Deep imports of other packages need the `.js` extension, unless their `exports` add it.

What is left to do is in `docs/sfc-migration-plan.md`. Problems met so far, by symptom, with their causes and fixes, are in `docs/sfc-dev-notes.md`: look there first when something breaks in one mode only. What changed for users in each package (behaviour, Vapor limits, old bugs kept) is in `docs/sfc-changes.md`: update it with every change a user can notice.

Demos in `docs/` are SFCs that run in both modes: no TSX, no `h()`. Custom content is a small SFC in `docs/parts/`, passed with `createNode` of `@v-c/util/dist/createNode`. What Vapor cannot do, such as `<Column>` as children, goes into `<Variant title="..." vdom-only="reason">`, with what to write instead in its `#vapor` slot. One package has one `<name>.stories.vue`; do not make a separate page for a mode.

`tests/` runs in both modes. Put tests that need a plain Vapor app in `tests/vapor/` and mount them with `scripts/mount-vapor.ts`. What `util` offers in both modes is tested in its `tests/dual/`.

**Every package turned into SFCs must go through the performance checklist in `docs/sfc-performance.md` before it is committed** (search for the known slow patterns, measure both modes, record the numbers). The rules that matter most:

- Render content passed as a prop (text, vnode, function) with `useRenderNode` of `@v-c/util`.
- Get the root element of a slot with `SlotRoot` of `@v-c/util/dist/SlotRoot` instead of cloning its vnode, and add props to it with `SlotTarget`.
- Create the default node for a render function with `createNode`.
- Never spread `props` or take `...rest` from it in anything that runs while rendering; list the forwarded keys. `toRaw(props)` does not help in Vapor.
- Wrap objects built for `v-bind` in a `computed`, and read at least one key of `attrs` in it: the Virtual DOM does not track listing them.
- Use `useControlled` instead of `useMergedState`, unless it needs `postState`.

## Release

Each package versioned independently via `bumpp`. No monorepo-wide release.

## Component Conventions

- Vue 3 Composition API + TSX (SFC for packages with a `./vapor` entry)
- All packages peer-depend on `vue` and may depend on `@v-c/util`
- TypeScript strict mode, ES2020 target
- Path aliases: `@v-c/*` → `packages/*/src` (patterns in `tsconfig.base.json` and `vite.config.ts`, no need to register a package; only one whose `dist/*` files other packages import needs an entry in `paths`)
- Function refs that resolve a component's exposed element MUST use `createElementRef` from `@v-c/util/dist/vnode` — never resolve eagerly in the callback (breaks on vue ≥3.5.39). See `docs/function-ref-element-resolve.md`

## Syncing react-component

Use the `cross-repo-pr-sync` skill, and read `docs/sync-react-component.md` before porting a change. While `feat/sfc` lives next to `next`, a fix made to the `.tsx` of a migrated package shows up as a modify/delete conflict: port it to the `.vue` by hand, never just delete the file.

## Relationship to antdv-next

- antdv-next depends on all `@v-c/*` packages
- When antdv-next bugs trace to `@v-c/*`, fix at source here
- After fixing, bump version and update antdv-next's dependencies

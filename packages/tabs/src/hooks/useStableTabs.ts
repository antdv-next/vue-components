import type { Tab } from '../interface'

/**
 * Keeps a tab that was replaced by an equal one, see `useStable`.
 *
 * The Virtual DOM must not: a plain object can be changed in place, and only the current one is.
 * Vapor uses `useStableTabs.vapor.ts` in its place.
 */
export default function useStableTabs(getTabs: () => Tab[]): () => Tab[] {
  return getTabs
}

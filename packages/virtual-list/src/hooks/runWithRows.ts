/**
 * Calls `callback` once all the rows of this render are known. Here they are already:
 * Vue sets function refs while it renders. Vapor uses `runWithRows.vapor.ts` in its place.
 */
export default function runWithRows(callback: () => void) {
  callback()
}

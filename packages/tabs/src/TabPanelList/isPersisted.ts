/**
 * The `persisted` of the `Transition` of a pane: whether only `v-show` runs the hooks.
 *
 * `v-show` runs them for a pane that was just created too, so without `persisted` they would
 * run twice. It has no part in it when a pane is destroyed. Vue reads this again then, so a
 * pane may be persisted until it is hidden.
 *
 * Vapor uses `isPersisted.vapor.ts` in its place.
 */
export default function isPersisted(destroyed: boolean, active: boolean) {
  return !destroyed || active
}

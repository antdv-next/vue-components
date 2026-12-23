import type { CollapsePanelProps } from '../interface'

/**
 * The `persisted` of the panel's `Transition`: whether only `v-show` runs the hooks.
 *
 * `v-show` runs them for an element that was just created too, so without `persisted` they
 * would run twice. It has no part in it when a panel is destroyed. Vue reads this again
 * then, so a panel may be persisted until it closes.
 *
 * Vapor uses `isPersisted.vapor.ts` in its place.
 */
export default function isPersisted(props: CollapsePanelProps) {
  return !props.destroyOnHidden || !!props.isActive
}

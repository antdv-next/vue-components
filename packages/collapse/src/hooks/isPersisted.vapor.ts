import type { CollapsePanelProps } from '../interface'

/** Vapor keeps what it has read when a panel opens, and runs the hooks once in any case. */
export default function isPersisted(props: CollapsePanelProps) {
  return !props.destroyOnHidden
}

import type { ActionType, AlignType, AnimationType, ArrowTypeOuter, BuildInPlacements } from './interface'
import Portal from '@v-c/portal'
import { withPortal } from './portal'
import Trigger from './Trigger.vue'

export type {
  ActionType,
  AlignType,
  AnimationType,
  ArrowTypeOuter as ArrowType,
  BuildInPlacements,
}
export type { TriggerProps, TriggerRef } from './interface'

export function generateTrigger(PortalComponent: any = Portal): typeof Trigger {
  const { setup } = Trigger as any
  return {
    ...Trigger as any,
    // Vue counts the arguments
    setup: (props: any, context: any) => withPortal(PortalComponent, () => setup(props, context)),
  }
}

export { Trigger }
export default Trigger
export { default as UniqueProvider } from './UniqueProvider'
export type { UniqueProviderProps } from './UniqueProvider'

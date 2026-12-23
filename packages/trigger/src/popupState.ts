import type { PortalProps } from '@v-c/portal'
import type { Ref } from 'vue'
import type { TriggerContextProps } from './context'
import type { AlignType, ArrowTypeOuter, TriggerProps } from './interface'

/** What only exists once the popup has rendered, see `Trigger.vue`. */
export interface OpenEffects {
  ready: Ref<boolean>
  offsetX: Ref<number>
  offsetY: Ref<number>
  offsetR: Ref<number>
  offsetB: Ref<number>
  arrowX: Ref<number>
  arrowY: Ref<number>
  scaleX: Ref<number>
  scaleY: Ref<number>
  alignInfo: Ref<AlignType>
  renewCount: Ref<number>
  onAlign: (motionPrepare?: boolean, renew?: boolean) => void
  onPopupPointerDown: () => void
}

/** What `Trigger` hands to `TriggerPopup`. It never changes, so it can be destructured. */
export interface PopupState {
  portal: any
  context: Ref<TriggerContextProps>
  triggerProps: Readonly<TriggerProps>
  effects: Ref<OpenEffects | null>
  targetEle: Ref<HTMLElement | undefined>
  mergedOpen: Ref<boolean>
  inMotion: Ref<boolean>
  innerArrow: Ref<ArrowTypeOuter | null>
  alignedClassName: Ref<string>
  targetWidth: Ref<number>
  targetHeight: Ref<number>
  getAlignInfo: () => AlignType
  setPopupRef: (node: any) => void
  triggerAlign: VoidFunction
  onPopupMouseEnter: (event: MouseEvent) => void
  onPopupMouseLeave: (event: MouseEvent) => void
  onVisibleChanged: (visible: boolean) => void
  onPrepare: (element?: Element) => Promise<void>
  onEsc: NonNullable<PortalProps['onEsc']>
}

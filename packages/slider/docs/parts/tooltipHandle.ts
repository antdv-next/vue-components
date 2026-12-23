import type { RenderProps } from '../../src/interface'
import createNode from '@v-c/util/dist/createNode'
import HandleTooltip from './HandleTooltip.vue'

/** A `handleRender` that puts the handle into a tooltip. `getTipProps` returns more props for the tooltip. */
export function createTooltipHandle(getTipProps?: () => Record<string, any>) {
  return (info: RenderProps) => createNode(
    HandleTooltip,
    () => ({ value: info.value, visible: info.dragging, ...getTipProps?.() }),
    { default: () => info.node },
  )
}

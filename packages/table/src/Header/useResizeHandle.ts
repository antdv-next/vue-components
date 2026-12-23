import type { Key } from '../interface'
import { h } from 'vue'

export type StartResize = (event: MouseEvent, headerCell: HTMLElement) => void

function stopPropagation(event: Event) {
  event.stopPropagation()
}

/**
 * The handle in a resizable header cell, as the `appendNode` of the cell. Vapor uses
 * `useResizeHandle.vapor.ts` in its place.
 */
export default function useResizeHandle() {
  return (_columnKey: Key, prefixCls: string, startResize: StartResize): any => h('span', {
    class: `${prefixCls}-resize-handle`,
    onMousedown: (event: MouseEvent) => {
      const headerCell = (event.currentTarget as HTMLElement).parentElement
      if (headerCell) {
        startResize(event, headerCell)
      }
    },
    onClick: stopPropagation,
  })
}

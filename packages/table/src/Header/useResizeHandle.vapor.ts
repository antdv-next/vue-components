import type { Key } from '../interface'
import type { StartResize } from './useResizeHandle'

interface Handle {
  startResize: StartResize
  render: () => HTMLElement
}

/**
 * `useResizeHandle` for Vapor. The handle of a column stays the same: replaced at the end of
 * a drag, it would miss the click that the browser sends then, and the cell would get it.
 */
export default function useResizeHandle() {
  const handles = new Map<Key, Handle>()

  return (columnKey: Key, prefixCls: string, startResize: StartResize): any => {
    let handle = handles.get(columnKey)
    if (!handle) {
      const created: Handle = {
        startResize,
        render: () => {
          const span = document.createElement('span')
          span.className = `${prefixCls}-resize-handle`
          span.addEventListener('mousedown', (event) => {
            if (span.parentElement) {
              created.startResize(event, span.parentElement)
            }
          })
          span.addEventListener('click', event => event.stopPropagation())
          return span
        },
      }
      handles.set(columnKey, handle = created)
    }
    handle.startResize = startResize
    return handle.render
  }
}

import { toArray } from '@v-c/util/dist/Children/toArray'
import { cloneFreshVNode } from '@v-c/util/dist/vnode'
import { isVNode } from 'vue'

export function parseChildren(children: any | undefined, keyPath: (string | undefined)[]): any[] {
  return toArray(children).map((child, index) => {
    if (isVNode(child)) {
      const key = child.key
      let eventKey = (child.props as any)?.eventKey ?? key
      const emptyKey = eventKey === null || eventKey === undefined
      if (emptyKey) {
        eventKey = `tmp_key-${[...keyPath, index].join('-')}`
      }
      const cloneProps = { key: eventKey, eventKey } as any

      if (process.env.NODE_ENV !== 'production' && emptyKey) {
        cloneProps.warnKey = true
      }

      // The overflow popup renders the items of the menu a second time
      return cloneFreshVNode(child, cloneProps)
    }
    return child
  })
}

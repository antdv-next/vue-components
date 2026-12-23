import type { ShallowRef } from 'vue'
import type { CollapsePanelProps } from '../interface'
import { getCurrentInstance, onBeforeUpdate, shallowRef } from 'vue'

/**
 * A version for the contents of the panels, to be called once per render of the collapse.
 *
 * The contents are left alone only if nothing but the active keys has changed. Any other
 * render comes from the user: the vnode is new when the parent has rendered.
 *
 * Vapor uses `useContentVersion.vapor.ts` in its place.
 */
export default function useContentVersion(getItems: () => unknown, getActiveKey: () => unknown) {
  const instance = getCurrentInstance()!
  let rendered: unknown[] = []
  let contentVersion = 0

  return (): unknown => {
    const current = [instance.vnode, getItems(), getActiveKey()]
    if (
      rendered[0] !== current[0]
      || rendered[1] !== current[1]
      || rendered[2] === current[2]
    ) {
      contentVersion += 1
    }
    rendered = current
    return contentVersion
  }
}

/**
 * The version for the content of one panel, which changes with each render of it that has
 * to reach the content.
 *
 * Only `Collapse` knows whether its parent has rendered, which may change what the
 * content reads. Without it, every render has to reach the content. Opening the panel
 * does as well, what the content reads may have changed while it was closed. So does a
 * render without a new vnode, which comes from something the user changed, e.g. in
 * `expandIcon`.
 */
export function useBodyVersion(props: CollapsePanelProps, attrs: Record<string, any>): Readonly<ShallowRef<unknown>> {
  const instance = getCurrentInstance()!
  let renderedVNode = instance.vnode
  let wasActive = props.isActive
  let ownVersion = 0

  const getVersion = () => {
    const { contentVersion } = attrs
    return contentVersion === undefined ? {} : `${contentVersion}-${ownVersion}`
  }

  // A ref, because the content is in the slot of `Transition`, which a render of the panel
  // does not call again
  const version = shallowRef<unknown>(getVersion())
  onBeforeUpdate(() => {
    const { isActive } = props
    if ((isActive && !wasActive) || renderedVNode === instance.vnode) {
      ownVersion += 1
    }
    wasActive = isActive
    renderedVNode = instance.vnode
    version.value = getVersion()
  })
  return version
}

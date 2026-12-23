// @ts-expect-error `createDynamicComponent` and `remove` are only in Vue 3.6
import { createDynamicComponent, remove } from 'vue'
import useRenderNode from './hooks/useRenderNode.vapor'

type Render = (node: any) => any

interface Place { node: any, parent: Node, next: Node | null }

/** The nodes that Vue takes out of the document to remove a block. */
function getRoots(block: any): any[] {
  if (!block || block instanceof Node)
    return block ? [block] : []
  return Array.isArray(block) ? block.flatMap(getRoots) : getRoots(block.block ?? block.nodes)
}

/**
 * Renders `content`, inside of what the function from `getRender` returns if there is one,
 * as for `modalRender` of a dialog. The element stays the same whenever that runs again,
 * and keeps its state, its scroll positions and the focus.
 */
export default function renderAround(content: HTMLElement, getRender: () => Render | undefined) {
  const renderNode = useRenderNode()

  let current: any
  let root: Document | undefined
  let focused: HTMLElement | null | undefined
  let scrolled: [el: Element, top: number, left: number][] = []
  let transition: any

  const remember = () => {
    root = content.getRootNode() as Document
    focused = root.activeElement as HTMLElement | null | undefined
    scrolled = [content, ...content.querySelectorAll('*')]
      .filter(el => el.scrollTop || el.scrollLeft)
      .map(el => [el, el.scrollTop, el.scrollLeft])
    transition = (content as any).$transition
  }

  // Taking an element out of the document resets these
  const restore = () => {
    scrolled.forEach(([el, top, left]) => {
      el.scrollTop = top
      el.scrollLeft = left
    })
    const active = root?.activeElement
    if (focused?.isConnected && (!active || active === root!.body))
      focused.focus({ preventScroll: true })
  }

  const block = createDynamicComponent(() => {
    if (current)
      remember()
    const render = getRender()
    const next = render ? renderNode(render, content) : content
    // The same element again: there is nothing to replace
    if (current?.block instanceof Node && next?.block === current.block) {
      next.dispose()
      restore()
      return current
    }
    return current = next
  })

  // Vue runs `render`, then removes what was there before, and inserts the new nodes last.
  // What `render` has put into a new place already would be removed from there.
  ;(block.bu ||= []).push(() => {
    const parent = block.anchor.parentNode
    const previous = block.nodes
    const moved: Place[] = [...new Set([content, ...getRoots(previous)])]
      .filter(node => node.parentNode && node.parentNode !== parent)
      .map(node => ({ node, parent: node.parentNode, next: node.nextSibling }))
    // The Transition of a new wrapper has nothing to do with the end of the old one
    const element = content as any
    const added = element.$transition
    const isNew = added !== transition || moved.some(({ node }) => node === content)
    if (isNew)
      element.$transition = undefined
    block.nodes = []
    remove(previous, parent ?? undefined)
    if (isNew)
      element.$transition = added
    moved.reverse().forEach(({ node, parent, next }) => {
      if (node.parentNode !== parent)
        parent.insertBefore(node, next?.parentNode === parent ? next : null)
    })
  })
  ;(block.u ||= []).push(restore)
  return block
}

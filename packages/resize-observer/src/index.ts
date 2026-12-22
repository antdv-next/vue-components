import Collection from './Collection.vue'
import ResizeObserver from './ResizeObserver.vue'
import { _rs } from './utils/observerUtil'

export type { OnResize, ResizeObserverProps, SizeInfo } from './interface'
export { default as useResizeObserver } from './useResizeObserver'
export {
  /** @private Test only for mock trigger resize event */
  _rs,
}

export default Object.assign(ResizeObserver, { Collection })

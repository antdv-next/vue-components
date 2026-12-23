import { INVALIDATE, RESPONSIVE } from './constants'
import Overflow from './Overflow.vue'
import RawItem from './RawItem.vue'

export type { OverflowProps } from './interface'
export { default as OverflowContextProvider } from './OverflowContextProvider.vue'

export default Object.assign(Overflow, { Item: RawItem, RESPONSIVE, INVALIDATE })

import type { SelectorProps } from '../../../interface'
import { callHandlers } from '../../../utils/miscUtil'

/** The listeners that belong to the root element, and not to an input */
export default function useRootProps(props: SelectorProps) {
  return {
    onMouseenter: (event: MouseEvent) => callHandlers(props.onMouseenter, event),
    onMouseleave: (event: MouseEvent) => callHandlers(props.onMouseleave, event),
  }
}

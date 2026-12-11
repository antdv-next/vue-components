import type { DisplayValueType } from '../interface'
import { defineComponent, isVNode, toRaw } from 'vue'

export interface PoliteProps {
  visible: boolean
  values: DisplayValueType[]
}

const Polite = defineComponent<PoliteProps>(
  (props) => {
    return () => {
      const { visible, values } = toRaw(props)

      if (!visible) {
        return null
      }

      // Only cut part of values since it's a screen reader
      const MAX_COUNT = 50

      return (
        <span
          aria-live="polite"
          style={{ width: 0, height: 0, position: 'absolute', overflow: 'hidden', opacity: 0 }}
        >
          {/* Merge into one string to make screen reader work as expect */}
          {`${values
            .slice(0, MAX_COUNT)
            .map(({ label, value }) => (['number', 'string'].includes(typeof label) ? label : ((isVNode(label) || Array.isArray(label)) ? label : value)))
            .join(', ')}`}
          {values.length > MAX_COUNT ? ', ...' : null}
        </span>
      )
    }
  },
  {
    name: 'Polite',
    inheritAttrs: false,
  },
)

export default Polite

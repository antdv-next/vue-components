import type { DefaultPanelProps } from './DefaultPanel.tsx'
import { defineComponent, toRaw } from 'vue'
import DefaultPanel from './DefaultPanel.tsx'

const TourStep = defineComponent<DefaultPanelProps>(
  (props, { attrs }) => {
    return () => {
      const { current, renderPanel } = toRaw(props)
      return (
        <>
          {
            typeof renderPanel === 'function'
              ? (renderPanel({ ...props, ...attrs } as DefaultPanelProps, current!))
              : (<DefaultPanel {...props} />)
          }
        </>
      )
    }
  },
  {
    name: 'TourStep',
    inheritAttrs: false,
  },
)

export default TourStep

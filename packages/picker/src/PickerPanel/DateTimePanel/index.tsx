import type { SharedPanelProps } from '../../interface'
import { omit } from '@v-c/util'
import { computed, defineComponent, toRaw } from 'vue'
import useTimeInfo from '../../hooks/useTimeInfo'
import { fillTime } from '../../utils/dateUtil'
import DatePanel from '../DatePanel'
import TimePanel from '../TimePanel'

const DateTimePanel = defineComponent<SharedPanelProps>(
  (props) => {
    const generateConfig = computed(() => props.generateConfig!)
    const showTime = computed(() => (typeof props.showTime === 'object' ? props.showTime : {}))

    const [getValidTime] = useTimeInfo(generateConfig as any, showTime)

    return () => {
      const { prefixCls, generateConfig, onSelect, value, pickerValue, onHover } = toRaw(props)
      const panelPrefixCls = `${prefixCls}-datetime-panel`

      const mergeTime = (date: any) => {
        if (value) {
          return fillTime(generateConfig as any, date, value)
        }
        return fillTime(generateConfig as any, date, pickerValue)
      }

      const onDateHover = (date: any) => {
        onHover?.(date ? mergeTime(date) : date)
      }

      const onDateSelect = (date: any) => {
        const cloneDate = mergeTime(date)
        onSelect?.(getValidTime(cloneDate, cloneDate))
      }

      const datePanelProps = {
        ...omit(toRaw(props), ['onSelect', 'onHover']),
        onSelect: onDateSelect,
        onHover: onDateHover,
      }
      // A copy, since a vnode must not share the props object of this instance
      const timePanelProps = { ...toRaw(props) }
      return (
        <div class={panelPrefixCls}>
          <DatePanel {...datePanelProps} />
          <TimePanel {...timePanelProps} />
        </div>
      )
    }
  },
  {
    name: 'DateTimePanel',
    inheritAttrs: false,
  },
)

export default DateTimePanel

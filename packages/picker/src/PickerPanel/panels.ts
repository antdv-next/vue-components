import type { InternalMode } from '../interface'
import DatePanel from './DatePanel/index.vue'
import DateTimePanel from './DateTimePanel/index.vue'
import DecadePanel from './DecadePanel/index.vue'
import MonthPanel from './MonthPanel/index.vue'
import QuarterPanel from './QuarterPanel/index.vue'
import TimePanel from './TimePanel/index.vue'
import WeekPanel from './WeekPanel/index.vue'
import YearPanel from './YearPanel/index.vue'

const DefaultComponents: Record<InternalMode, any> = {
  date: DatePanel,
  datetime: DateTimePanel,
  week: WeekPanel,
  month: MonthPanel,
  quarter: QuarterPanel,
  year: YearPanel,
  decade: DecadePanel,
  time: TimePanel,
}

export default DefaultComponents

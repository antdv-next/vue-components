<script setup lang="ts">
import type { GenerateConfig } from '../generate'
import type { PanelBodyProps, PanelCell } from './interface'
import { clsx } from '@v-c/util'
import { computed } from 'vue'
import { isCustomCellRender } from '../PickerInput/hooks/useCellRender'
import { formatValue, isInRange, isSame } from '../utils/dateUtil'
import { isEnteringEnabledCell } from '../utils/uiUtil'
import { usePanelContext, usePickerHackContext } from './context'
import useCellNode from './useCellNode'

defineOptions({ name: 'PanelBody', inheritAttrs: false })

const props = withDefaults(defineProps<PanelBodyProps>(), { cellSelection: undefined })

const context = usePanelContext()!
const pickerHackContext = usePickerHackContext()
const renderCellNode = useCellNode()

const cellPrefixCls = computed(() => `${context.value.prefixCls}-cell`)
const customRender = computed(() => isCustomCellRender(context.value.cellRender, context.value.panelType))

/** No `computed`: `disabledDate` runs for each render of the Virtual DOM, and Vapor caches it anyway. */
function getRows() {
  const { panelType, generateConfig = {} as GenerateConfig<any>, locale = {} as any } = context.value
  const { rowNum, colNum, baseDate, getCellDate, prefixColumn, titleFormat } = props
  const disabledDate = props.disabledDate || context.value.disabledDate

  const rows: PanelCell[][] = []

  for (let row = 0; row < rowNum; row += 1) {
    const cells: PanelCell[] = []

    for (let col = 0; col < colNum; col += 1) {
      const date = getCellDate(baseDate, row * colNum + col)
      const disabled = disabledDate?.(date, { type: panelType })

      if (col === 0 && prefixColumn) {
        // Without the one of the month or year panel
        cells.push({ key: 'week', date, disabled: context.value.disabledDate?.(date, { type: 'week' }), prefix: true })
      }

      const title = titleFormat ? formatValue(date, { locale, format: titleFormat, generateConfig })! : undefined
      cells.push({ key: col, date, disabled, title })
    }

    rows.push(cells)
  }

  return rows
}

function getRowAttrs([{ date }]: PanelCell[]) {
  // Bound as an object, because `:class` leaves an empty attribute
  return { class: props.rowClassName?.(date) }
}

/** Read once for all cells */
const cellState = computed(() => {
  const {
    panelType,
    classNames: panelClassNames,
    generateConfig = {} as GenerateConfig<any>,
    hoverValue,
    hoverRangeValue,
    locale = {} as any,
    prefixCls,
    values,
  } = context.value
  const { cellSelection = true, getCellClassName } = props
  return {
    panelType,
    itemCls: panelClassNames?.item,
    generateConfig,
    hoverValue,
    hoverRangeValue,
    locale,
    prefixCls,
    values,
    cellSelection,
    getCellClassName,
  }
})

function getCellClass({ date, disabled, prefix }: PanelCell) {
  const cellCls = cellPrefixCls.value

  if (prefix) {
    return clsx(cellCls, `${cellCls}-week`, disabled && `${cellCls}-disabled`)
  }

  const {
    panelType,
    itemCls,
    generateConfig,
    hoverValue,
    hoverRangeValue,
    locale,
    values,
    cellSelection,
    getCellClassName,
  } = cellState.value

  let inRange = false
  let rangeStart = false
  let rangeEnd = false

  if (cellSelection && hoverRangeValue) {
    const [hoverStart, hoverEnd] = hoverRangeValue
    inRange = isInRange(generateConfig, hoverStart, hoverEnd, date)
    rangeStart = isSame(generateConfig, locale, date, hoverStart, panelType)
    rangeEnd = isSame(generateConfig, locale, date, hoverEnd, panelType)
  }

  return clsx(cellCls, itemCls, {
    [`${cellCls}-disabled`]: disabled,
    [`${cellCls}-hover`]: (hoverValue || []).some(hoverDate =>
      isSame(generateConfig, locale, date, hoverDate, panelType),
    ),
    [`${cellCls}-in-range`]: inRange && !rangeStart && !rangeEnd,
    [`${cellCls}-range-start`]: rangeStart,
    [`${cellCls}-range-end`]: rangeEnd,
    [`${cellCls}-selected`]:
      !hoverRangeValue
      // WeekPicker use row instead
      && panelType !== 'week'
      && (values || []).some(singleValue =>
        singleValue && isSame(generateConfig, locale, date, singleValue, panelType),
      ),
    ...getCellClassName(date),
  })
}

function renderCell({ date }: PanelCell) {
  return renderCellNode(context.value.cellRender!, date, {
    get prefixCls() { return context.value.prefixCls },
    get today() { return context.value.now },
    get type() { return context.value.panelType },
    get locale() { return context.value.locale || {} as any },
  }, `${cellPrefixCls.value}-inner`, () => props.getCellText(date))
}

function onCellClick({ date, disabled }: PanelCell) {
  if (!disabled) {
    context.value.onSelect?.(date)
  }
}

function onCellDblClick({ disabled, prefix }: PanelCell) {
  if (!disabled && !prefix) {
    pickerHackContext?.value?.onCellDblClick?.()
  }
}

function onCellEnter({ date, disabled }: PanelCell) {
  if (!disabled) {
    context.value.onHover?.(date)
  }
}

function onCellLeave(event: MouseEvent, { disabled }: PanelCell) {
  if (!disabled && !isEnteringEnabledCell(event, cellPrefixCls.value)) {
    context.value.onHover?.(null)
  }
}
</script>

<template>
  <div :class="clsx(`${context.prefixCls}-body`, context.classNames?.body)" :style="context.styles?.body">
    <table :class="clsx(`${context.prefixCls}-content`, context.classNames?.content)" :style="context.styles?.content">
      <thead v-if="headerCells">
        <tr>
          <th v-for="(cell, index) in headerCells" :key="index">
            <span v-if="cell.hidden" style="width: 0; height: 0; position: absolute; overflow: hidden; opacity: 0">{{ cell.text }}</span>
            <template v-else>
              {{ cell.text }}
            </template>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in getRows()" :key="index" v-bind="getRowAttrs(row)">
          <td
            v-for="cell in row"
            :key="cell.key"
            :title="cell.title"
            :class="getCellClass(cell)"
            :style="cell.prefix ? undefined : context.styles?.item"
            @click="onCellClick(cell)"
            @dblclick="onCellDblClick(cell)"
            @mouseenter="onCellEnter(cell)"
            @mouseleave="onCellLeave($event, cell)"
          >
            <component :is="renderCell(cell)" v-if="customRender && !cell.prefix" />
            <div v-else :class="`${cellPrefixCls}-inner`">
              {{ cell.prefix ? prefixColumn!(cell.date) : getCellText(cell.date) }}
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

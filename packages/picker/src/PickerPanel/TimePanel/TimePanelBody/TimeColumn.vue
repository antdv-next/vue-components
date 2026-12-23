<script setup lang="ts">
import type { TimeColumnProps, Unit } from '../../interface'
import { clsx } from '@v-c/util'
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { isCustomCellRender } from '../../../PickerInput/hooks/useCellRender'
import { getEnteredSibling } from '../../../utils/uiUtil'
import { usePanelContext } from '../../context'
import useCellNode from '../../useCellNode'
import useScrollTo from './useScrollTo'
import { flattenUnits, LIST_ITEM_LABEL_MAP, LIST_LABEL_MAP } from './util'

defineOptions({ name: 'TimeColumn' })

const props = withDefaults(defineProps<TimeColumnProps>(), { changeOnScroll: undefined })

const SCROLL_DELAY = 300

const context = usePanelContext()!
const renderCellNode = useCellNode()
const ulRef = shallowRef<HTMLUListElement>()
let checkDelay: ReturnType<typeof setTimeout> | undefined

function clearDelayCheck() {
  clearTimeout(checkDelay)
}

const [syncScroll, stopScroll, isScrolling] = useScrollTo(ulRef, computed(() => props.value ?? props.optionalValue))

watch(
  [() => props.value, () => props.optionalValue, () => flattenUnits(props.units)],
  () => {
    syncScroll()
    clearDelayCheck()
  },
  { flush: 'post' },
)

onMounted(() => {
  syncScroll()
})

onBeforeUnmount(() => {
  stopScroll()
  clearDelayCheck()
})

function onInternalScroll(event: Event) {
  clearDelayCheck()
  const target = event.target as HTMLUListElement

  if (!isScrolling() && props.changeOnScroll) {
    checkDelay = setTimeout(() => {
      const ul = ulRef.value!
      const firstLi = ul.querySelector(`li`) as HTMLLIElement
      const firstLiTop = firstLi.offsetTop
      const liList = Array.from(ul.querySelectorAll(`li`)) as HTMLLIElement[]
      const liTopList = liList.map(li => li.offsetTop - firstLiTop)
      const liDistList = liTopList.map((top, index) => {
        if (props.units[index].disabled) {
          return Number.MAX_SAFE_INTEGER
        }
        return Math.abs(top - target.scrollTop)
      })

      const minDist = Math.min(...liDistList)
      const minDistIndex = liDistList.findIndex(dist => dist === minDist)
      const targetUnit = props.units[minDistIndex]
      if (targetUnit && !targetUnit.disabled) {
        props.onChange(targetUnit.value)
      }
    }, SCROLL_DELAY)
  }
}

// ========================= Focus =========================
// Tracks keyboard-navigation cursor separately from the committed value.
const focusedValue = shallowRef<number | string | null>(null)

// Reset cursor when the committed value changes (e.g. click or external update).
watch(() => props.value, () => {
  focusedValue.value = null
})

const tabFocusValue = computed(() => focusedValue.value ?? props.value ?? props.optionalValue)

// After keyboard navigation, move DOM focus to the new cursor cell.
let pendingFocus = false
watch(focusedValue, (nextValue) => {
  if (pendingFocus) {
    pendingFocus = false
    const index = props.units.findIndex(unit => unit.value === nextValue)
    ;(ulRef.value?.children[index] as HTMLElement | undefined)?.focus()
  }
}, { flush: 'post' })

/** React's `onBlur` bubbles; `focusout` is the Vue equivalent */
function onFocusOut(e: FocusEvent) {
  if (!ulRef.value?.contains(e.relatedTarget as Node)) {
    focusedValue.value = null
  }
}

// ========================= Keyboard =========================
function onCellKeyDown(e: KeyboardEvent) {
  const enabledUnits = props.units.filter(u => !u.disabled)
  const currentIdx = enabledUnits.findIndex(u => u.value === tabFocusValue.value)

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    pendingFocus = true
    const next = currentIdx < enabledUnits.length - 1 ? currentIdx + 1 : 0
    focusedValue.value = enabledUnits[next]?.value ?? null
  }
  else if (e.key === 'ArrowUp') {
    e.preventDefault()
    pendingFocus = true
    const prev = currentIdx > 0 ? currentIdx - 1 : enabledUnits.length - 1
    focusedValue.value = enabledUnits[prev]?.value ?? null
  }
  else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    const target = enabledUnits.find(u => u.value === tabFocusValue.value)
    if (target) {
      props.onChange(target.value)
    }
  }
}

// ========================= Cells ==========================
const cellPrefixCls = computed(() => `${context.value.prefixCls}-time-panel-cell`)
const cellCls = computed(() => clsx(cellPrefixCls.value, context.value.classNames?.item))
const customRender = computed(() => isCustomCellRender(context.value.cellRender, 'time'))

function getCellClass({ value, disabled }: Unit) {
  const prefixCls = cellPrefixCls.value
  let cls = cellCls.value
  if (props.value === value) {
    cls += ` ${prefixCls}-selected`
  }
  if (disabled) {
    cls += ` ${prefixCls}-disabled`
  }
  return cls
}

function renderCell({ label, value }: Unit) {
  return renderCellNode(context.value.cellRender!, value, {
    get prefixCls() { return context.value.prefixCls },
    get today() { return context.value.now },
    type: 'time',
    get subType() { return props.type },
    get locale() { return context.value.locale },
  }, `${cellPrefixCls.value}-inner`, () => label)
}

function onCellClick({ value, disabled }: Unit) {
  if (!disabled) {
    props.onChange(value)
  }
}

function onCellDblClick({ disabled }: Unit) {
  if (!disabled) {
    props.onDblClick?.()
  }
}

function onCellLeave(event: MouseEvent) {
  if (!getEnteredSibling(event, 'li', 'ul')) {
    props.onHover(null!)
  }
}
</script>

<template>
  <ul
    ref="ulRef"
    role="listbox"
    :aria-label="context.locale ? LIST_LABEL_MAP[type](context.locale) : undefined"
    :class="`${context.prefixCls}-time-panel-column`"
    :data-type="type"
    @scroll="onInternalScroll"
    @focusout="onFocusOut"
  >
    <li
      v-for="unit in units"
      :key="unit.value"
      :aria-label="context.locale ? LIST_ITEM_LABEL_MAP[type](unit.value, context.locale) : undefined"
      :tabindex="tabFocusValue === unit.value ? 0 : -1"
      role="option"
      :aria-selected="value === unit.value"
      :aria-disabled="unit.disabled"
      :style="context.styles?.item"
      :class="getCellClass(unit)"
      :data-value="unit.value"
      @click="onCellClick(unit)"
      @dblclick="onCellDblClick(unit)"
      @mouseenter="onHover(unit.value)"
      @mouseleave="onCellLeave"
      @keydown="onCellKeyDown"
    >
      <component :is="renderCell(unit)" v-if="customRender" />
      <div v-else :class="`${cellPrefixCls}-inner`">
        {{ unit.label }}
      </div>
    </li>
  </ul>
</template>

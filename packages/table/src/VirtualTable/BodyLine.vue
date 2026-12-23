<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { BodyLineProps } from './interface'
import { clsx } from '@v-c/util'
import { computed, mergeProps, toRef } from 'vue'
import useExpandedContent from '../Body/useExpandedContent'
import Cell from '../Cell/index.vue'
import { provideRowHover } from '../Cell/useHoverState'
import useRowInfo from '../hooks/useRowInfo'
import { computedExpandedClassName } from '../utils/expandUtil'
import toTag from '../utils/tag'
import { omitClassName } from '../utils/valueUtil'
import { useInjectStaticContext } from './context'
import VirtualCell from './VirtualCell.vue'

defineOptions({ name: 'TableBodyLine' })

const props = defineProps<BodyLineProps<any>>()

const staticContext = useInjectStaticContext()

const rowIndex = toRef(() => props.index)
const rowInfo = useRowInfo(
  toRef(() => props.data?.record),
  toRef(() => props.rowKey),
  rowIndex,
  toRef(() => props.data?.indent || 0),
)
const { tableContext, rowSupportExpand, expanded, rowProps } = rowInfo
// Virtual rows render BodyLine instead of BodyRow, so they must provide the
// same per-row hover memo; otherwise rowSpan=1 cells never hover.
provideRowHover(rowIndex, tableContext)

const components = computed(() => ({
  row: staticContext.getComponent?.(['body', 'row'], 'div') || 'div',
  cell: staticContext.getComponent?.(['body', 'cell'], 'div') || 'div',
}))

// ===================== Expanded Row =====================
const getExpandedContent = useExpandedContent(tableContext, () => ({
  get record() {
    return props.data.record
  },
  get index() {
    return props.index
  },
  get indent() {
    return props.data.indent
  },
  get expanded() {
    return expanded.value
  },
}))

// `extra` lines are the absolutely positioned overlay for `rowSpan` cells,
// they must not render the expanded content a second time.
const showExpandedRow = () => !props.extra && !!(tableContext.forceRender || expanded.value)

function getExpandedRowAttrs() {
  const { record, indent } = props.data
  return {
    class: clsx(
      `${tableContext.prefixCls}-expanded-row`,
      `${tableContext.prefixCls}-expanded-row-level-${indent + 1}`,
      computedExpandedClassName(tableContext.expandedRowClassName, record, props.index, indent),
    ),
    style: { display: expanded.value ? undefined : 'none' },
  }
}

function getExpandedCellProps() {
  const { prefixCls, fixColumn, componentWidth } = tableContext
  const rowCellCls = `${prefixCls}-expanded-row-cell`
  return {
    component: components.value.cell,
    prefixCls,
    className: clsx(rowCellCls, { [`${rowCellCls}-fixed`]: fixColumn }),
    additionalProps: fixColumn ? { style: { '--virtual-width': `${componentWidth}px` } } : {},
    // A prop, not a slot: the content memo of Cell can't see a slot change
    children: getExpandedContent(),
  } as any
}

// ========================= Row ==========================
function getRowAttrs() {
  const { data, index, className, rowKey, style, extra } = props
  const { record, indent } = data
  const { prefixCls, scrollX } = tableContext

  const rowStyle: CSSProperties = {
    ...(style || {}),
    width: typeof scrollX === 'number' ? `${scrollX}px` : (scrollX as any),
  }
  if (extra) {
    rowStyle.position = 'absolute'
    rowStyle.pointerEvents = 'none'
  }

  const mergedRowProps = rowProps.value as Record<string, any>
  const rowPropsStyle = mergedRowProps.style
  // rc-table#1487 / #1482: thread `classNames.body.row|cell` and
  // `styles.body.row|cell` plus `expandedRowClassName` into the virtual
  // BodyLine so virtual-mode tables get the same semantic targets as
  // the regular table.
  const expandedClsName = (tableContext as any).expandedRowClassName?.(record, index, indent)
  return mergeProps(omitClassName(mergedRowProps), {
    'data-row-key': rowKey,
    'class': clsx(
      className,
      `${prefixCls}-row`,
      mergedRowProps.className,
      mergedRowProps.class,
      tableContext.classNames?.body?.row,
      {
        [expandedClsName]: indent >= 1 && expandedClsName,
        [`${prefixCls}-row-extra`]: extra,
      },
    ),
    'style': {
      ...rowStyle,
      ...(typeof rowPropsStyle === 'object' ? rowPropsStyle : {}),
      ...tableContext.styles?.body?.row,
    },
  })
}

function getCells() {
  const { data, index, extra, getHeight } = props
  return tableContext.flattenColumns.map((column, colIndex) => ({
    component: components.value.cell,
    rowInfo,
    column,
    colIndex,
    indent: data.indent,
    index,
    renderIndex: data.index,
    record: data.record,
    inverse: extra,
    getHeight,
    className: tableContext.classNames?.body?.cell,
    style: tableContext.styles?.body?.cell,
    flattenItem: column.onCell ? data : undefined,
  }) as any)
}
</script>

<template>
  <div v-if="rowSupportExpand">
    <component :is="toTag(components.row)" v-bind="getRowAttrs()">
      <VirtualCell v-for="(cell, colIndex) in getCells()" :key="colIndex" v-bind="cell" />
    </component>
    <component
      :is="toTag(components.row)"
      v-if="showExpandedRow()"
      v-bind="getExpandedRowAttrs()"
    >
      <Cell v-bind="getExpandedCellProps()" />
    </component>
  </div>
  <component :is="toTag(components.row)" v-else v-bind="getRowAttrs()">
    <VirtualCell v-for="(cell, colIndex) in getCells()" :key="colIndex" v-bind="cell" />
  </component>
</template>

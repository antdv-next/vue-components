import type { Ref } from 'vue'
import type {
  ColumnGroupType,
  ColumnsType,
  ColumnType,
  Direction,
  ExpandColumnTitle,
  ExpandIconComponent,
  ExpandIconProps,
  FixedType,
  GetRowKey,
  Key,
  RenderExpandIcon,
  TriggerEventHandler,
} from '../../interface'
import type { ResizedWidth } from '../useResizableColumns'
import { warning } from '@v-c/util'
import { flattenChildren } from '@v-c/util/dist/props-util'
import { computed, h, isReactive, isVNode, shallowReactive, toRaw, unref, watch, withCtx } from 'vue'
import { EXPAND_COLUMN } from '../../constant'
import { DefaultExpandIcon, renderExpandIcon } from '../../utils/expandUtil'
import { INTERNAL_COL_DEFINE } from '../../utils/legacyUtil'
import { getColumnsKey } from '../../utils/valueUtil'
import useWidthColumns from './useWidthColumns'

const NO_KEYS: Set<Key> = new Set()

/**
 * `EXPAND_COLUMN` is a sentinel matched by reference. When `columns` comes from a deep
 * reactive source (component props, `reactive()` or `ref()`), every entry is handed out
 * as a proxy, so the raw value must be unwrapped before comparing identity.
 */
function isExpandColumn(column: any): boolean {
  return toRaw(column) === EXPAND_COLUMN
}

export function convertChildrenToColumns<RecordType>(children: any): ColumnsType<RecordType> {
  return flattenChildren(children)
    .filter(node => isVNode(node))
    .map((node: any) => {
      const { key, props, children: nodeChildren } = node
      const column: any = {
        key,
        ...(props || {}),
      }

      if (nodeChildren?.default) {
        // The group is never mounted, so Vue did not bind its slot to the owner. The slot
        // needs that for `resolveComponent` and refs, as it can run outside of a render.
        column.children = convertChildrenToColumns(withCtx(nodeChildren.default, nodeChildren._ctx)())
      }

      return column
    })
    .filter(Boolean)
}

/** Compare columns converted from children: by field, and groups by their leaves. */
function isSameColumns(prev: ColumnsType<any>, next: ColumnsType<any>): boolean {
  return prev.length === next.length && prev.every((prevColumn: any, index) => {
    const nextColumn: any = next[index]
    const keys = Object.keys(prevColumn)
    return keys.length === Object.keys(nextColumn).length && keys.every((key) => {
      const prevValue = prevColumn[key]
      const nextValue = nextColumn[key]
      return Object.is(prevValue, nextValue)
        || (key === 'children'
          && Array.isArray(prevValue)
          && Array.isArray(nextValue)
          && isSameColumns(prevValue, nextValue))
    })
  })
}

function filterHiddenColumns<RecordType>(columns: ColumnsType<RecordType>): ColumnsType<RecordType> {
  return columns
    .filter(column => column && typeof column === 'object' && !column.hidden)
    .map((column) => {
      const subColumns = (column as ColumnGroupType<RecordType>).children

      if (subColumns && subColumns.length > 0) {
        return {
          ...column,
          children: filterHiddenColumns(subColumns),
        }
      }

      return column
    })
}

function flatColumns<RecordType>(
  columns: ColumnsType<RecordType>,
  parentKey = 'key',
): ColumnType<RecordType>[] {
  return columns
    .filter(column => column && typeof column === 'object')
    .reduce((list, column, index) => {
      const { fixed } = column
      const parsedFixed
        = fixed === true || fixed === 'left' ? 'start' : fixed === 'right' ? 'end' : fixed
      const mergedKey = `${parentKey}-${index}`

      const subColumns = (column as ColumnGroupType<RecordType>).children
      if (subColumns && subColumns.length > 0) {
        return [
          ...list,
          ...flatColumns(subColumns, mergedKey).map(subColumn => ({
            ...subColumn,
            fixed: subColumn.fixed ?? parsedFixed,
          })),
        ]
      }
      return [
        ...list,
        {
          key: mergedKey,
          ...column,
          fixed: parsedFixed,
        },
      ]
    }, [] as ColumnType<RecordType>[])
}

export default function useColumns<RecordType>(
  options: {
    prefixCls?: Ref<string> | string
    columns?: Ref<ColumnsType<RecordType> | undefined> | ColumnsType<RecordType>
    /** Column vnodes, used when there are no `columns`. */
    children?: Ref<any> | any
    expandable: Ref<boolean> | boolean
    expandedKeys: Ref<Set<Key>> | Set<Key>
    /** Whether the user passes the keys, so that they only change with an update of the user. */
    controlledExpandedKeys?: Ref<boolean> | boolean
    columnTitle?: Ref<ExpandColumnTitle | undefined> | ExpandColumnTitle
    getRowKey: Ref<GetRowKey<RecordType>> | GetRowKey<RecordType>
    onTriggerExpand: TriggerEventHandler<RecordType>
    expandIcon?: Ref<RenderExpandIcon<RecordType> | undefined> | RenderExpandIcon<RecordType>
    ExpandIcon?: Ref<ExpandIconComponent<RecordType> | undefined> | ExpandIconComponent<RecordType>
    expandAllInfo?: Ref<Pick<ExpandIconProps<RecordType>, 'expanded' | 'expandable' | 'onClick'> | undefined>
    rowExpandable?: Ref<((record: RecordType) => boolean) | undefined> | ((record: RecordType) => boolean) | undefined
    /** The table data. Its replacement makes the expand column run `rowExpandable` again. */
    data?: Ref<readonly RecordType[]> | readonly RecordType[]
    expandIconColumnIndex?: Ref<number | undefined> | number
    expandedRowOffset?: number
    direction?: Ref<Direction> | Direction
    expandRowByClick?: Ref<boolean | undefined> | boolean | undefined
    columnWidth?: Ref<number | string | undefined> | number | string
    fixed?: Ref<FixedType | undefined> | FixedType
    scrollWidth?: Ref<number | null | undefined> | number | null | undefined
    clientWidth: Ref<number> | number
    resizedWidths?: Ref<Map<Key, ResizedWidth>>
  },
  transformColumns?: Ref<((columns: ColumnsType<RecordType>) => ColumnsType<RecordType>) | null> | ((columns: ColumnsType<RecordType>) => ColumnsType<RecordType>) | null,
): [
  columns: Ref<ColumnsType<RecordType>>,
  flattenColumns: Ref<readonly ColumnType<RecordType>[]>,
  realScrollWidth: Ref<number | undefined>,
  /** Leaf columns before resize widths and scroll-width filling are applied. */
  sourceFlattenColumns: Ref<readonly ColumnType<RecordType>[]>,
] {
  // Column vnodes and group slots are new on every render of the owner. Keep the previous
  // columns while they are equal: new ones would render every row again.
  const childrenColumns = computed<ColumnsType<RecordType>>((prev) => {
    const next = convertChildrenToColumns<RecordType>(unref(options.children))
    return prev && isSameColumns(prev, next) ? prev : next
  })

  const baseColumns = computed<ColumnsType<RecordType>>(() => {
    const newColumns = unref(options.columns) || childrenColumns.value
    return filterHiddenColumns(newColumns.slice())
  })

  // The keys come as a new Set after each toggle. Copying just the difference lets an expand
  // cell depend on its own key only, instead of all of them rendering again.
  const expandedKeySet = shallowReactive(new Set<Key>())
  watch(() => unref(options.expandable) ? unref(options.expandedKeys) : NO_KEYS, (keys) => {
    toRaw(expandedKeySet).forEach((key) => {
      if (!keys.has(key)) {
        expandedKeySet.delete(key)
      }
    })
    keys.forEach(key => expandedKeySet.add(key))
  }, { immediate: true })

  const withExpandColumns = computed<ColumnsType<RecordType>>(() => {
    if (unref(options.expandable)) {
      let cloneColumns = baseColumns.value.slice()

      const expandIconColumnIndex = unref(options.expandIconColumnIndex)
      if (process.env.NODE_ENV !== 'production' && expandIconColumnIndex !== undefined) {
        warning(
          false,
          '`expandIconColumnIndex` is deprecated. Please use `Table.EXPAND_COLUMN` in `columns` instead.',
        )
      }

      if (!cloneColumns.some(isExpandColumn)) {
        const expandColIndex = expandIconColumnIndex || 0
        const fixed = unref(options.fixed)
        const insertIndex
          = expandColIndex === 0 && (fixed === 'right' || fixed === 'end')
            ? baseColumns.value.length
            : expandColIndex
        if (insertIndex >= 0) {
          cloneColumns.splice(insertIndex, 0, EXPAND_COLUMN)
        }
      }

      if (
        process.env.NODE_ENV !== 'production'
        && cloneColumns.filter(c => isExpandColumn(c)).length > 1
      ) {
        warning(false, 'There exist more than one `EXPAND_COLUMN` in `columns`.')
      }

      const expandColumnIndex = cloneColumns.findIndex(isExpandColumn)
      cloneColumns = cloneColumns.filter(
        (column, index) => !isExpandColumn(column) || index === expandColumnIndex,
      )

      const prevColumn = baseColumns.value[expandColumnIndex]
      let fixedColumn: FixedType | undefined
      const fixed = unref(options.fixed)
      if (fixed) {
        fixedColumn = fixed
      }
      else {
        fixedColumn = prevColumn?.fixed
      }

      const prefixCls = unref(options.prefixCls) || ''
      const MergedExpandIcon = unref(options.ExpandIcon) || DefaultExpandIcon
      const expandAllInfo = unref(options.expandAllInfo)
      const expandAllNode = expandAllInfo
        ? h(MergedExpandIcon, { type: 'all', prefixCls, ...expandAllInfo } as any)
        : undefined
      const columnTitle = unref(options.columnTitle)
      const mergedColumnTitle = typeof columnTitle === 'function'
        ? (columnTitle as (props: { expandIcon: any }) => any)({ expandIcon: expandAllNode })
        : (columnTitle ?? expandAllNode)

      const expandColumn = {
        [INTERNAL_COL_DEFINE]: {
          className: `${prefixCls}-expand-icon-col`,
          columnType: 'EXPAND_COLUMN',
        },
        title: mergedColumnTitle,
        fixed: fixedColumn,
        className: `${prefixCls}-row-expand-icon-cell`,
        width: unref(options.columnWidth),
        render: (_: any, record: RecordType, index: number) => {
          const rowKey = unref(options.getRowKey)(record, index)
          const expanded = expandedKeySet.has(rowKey)
          const rowExpandable = unref(options.rowExpandable)
          const expandIcon = unref(options.expandIcon)
          const isPlain = !isReactive(record)
          // `rowExpandable` may read a plain record changed in place before the data was
          // replaced, which the cell can't see. So run again on each replacement.
          if (isPlain && rowExpandable) {
            void unref(options.data)
          }
          // The same goes for a toggled row, also with a custom icon. And when the user changes
          // the keys, anything else that isn't reactive may have changed along with them.
          if (
            unref(options.controlledExpandedKeys)
            || (isPlain && (rowExpandable || expandIcon !== renderExpandIcon))
          ) {
            void unref(options.expandedKeys)
          }
          const recordExpandable = rowExpandable ? rowExpandable(record) : true

          const icon = expandIcon
            ? expandIcon({
                prefixCls,
                expanded,
                expandable: recordExpandable,
                record,
                onExpand: options.onTriggerExpand,
              })
            : null

          if (unref(options.expandRowByClick)) {
            return <span onClick={e => e.stopPropagation()}>{icon}</span>
          }
          return icon
        },
      }

      return cloneColumns.map((col, index) => {
        const column = isExpandColumn(col) ? expandColumn : col
        if ((options.expandedRowOffset || 0) && index < (options.expandedRowOffset || 0)) {
          return {
            ...column,
            fixed: column.fixed || 'start',
          }
        }
        return column
      })
    }

    if (process.env.NODE_ENV !== 'production' && baseColumns.value.some(isExpandColumn)) {
      warning(false, '`expandable` is not config but there exist `EXPAND_COLUMN` in `columns`.')
    }

    return baseColumns.value.filter(col => !isExpandColumn(col))
  })

  const mergedColumns = computed(() => {
    let finalColumns = withExpandColumns.value
    const transform = unref(transformColumns)
    if (transform) {
      finalColumns = transform(finalColumns)
    }

    if (!finalColumns.length) {
      finalColumns = [{ render: () => null }] as ColumnsType<RecordType>
    }
    return finalColumns
  })

  const sourceFlattenColumns = computed(() => flatColumns(mergedColumns.value))

  const flattenColumns = computed(() => {
    const flat = sourceFlattenColumns.value
    const resizedWidths = unref(options.resizedWidths)
    if (!resizedWidths?.size) {
      return flat
    }

    // Keys match `getColumnsKey(flattenColumns)` used by the header handles and
    // sticky offsets. An entry only applies while the source `width` it was
    // committed against is unchanged (see `ResizedWidth`). Entries are not
    // limited to `resizable` columns: a commit also pins sibling widths so the
    // browser does not redistribute the dragged delta across the row.
    const keys = getColumnsKey(flat)
    return flat.map((column, index) => {
      const resized = resizedWidths.get(keys[index]!)
      return resized && resized.base === column.width
        ? { ...column, width: resized.width }
        : column
    })
  })

  const widthColumns = useWidthColumns(flattenColumns, options.scrollWidth, options.clientWidth)

  const filledColumns = computed(() => widthColumns.value[0])
  const realScrollWidth = computed(() => widthColumns.value[1])

  return [mergedColumns, filledColumns, realScrollWidth, sourceFlattenColumns]
}

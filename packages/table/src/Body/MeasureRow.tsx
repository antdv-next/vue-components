import type { ColumnType, Key } from '../interface'
import ResizeObserver from '@v-c/resize-observer'
import isVisible from '@v-c/util/dist/Dom/isVisible'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { cloneVNode, defineComponent, isVNode, ref } from 'vue'
import { useInjectTableContext } from '../context/TableContext'
import MeasureCell from './MeasureCell'

export interface MeasureRowProps {
  prefixCls: string
  onColumnResize: (key: Key, width: number) => void
  columnsKey: Key[]
  columns: readonly ColumnType<any>[]
}

// Deep-clone the title vnode tree so the measure-row copy doesn't share refs
// with the real header (fixes the sorter-page bug from da584d2). Hoisted out
// of setup so the function isn't recreated on every render.
function cloneTitle(title: any): any {
  if (Array.isArray(title)) {
    return title.map(node => cloneTitle(node))
  }
  if (isVNode(title)) {
    const cloned: any = cloneVNode(title, { ref: undefined })
    if (cloned.component) {
      // In a hydrated app a component vnode with an `el` adopts that node of the header
      cloned.el = null
      cloned.component = null
    }
    let children = cloned.children
    if (cloned.children?.default && typeof cloned.children.default === 'function') {
      children = filterEmpty(cloned.children?.default?.())
      if (Array.isArray(children)) {
        children = children.map((child: any) => cloneTitle(child))
      }
      else if (isVNode(children)) {
        children = cloneTitle(children)
      }
      cloned.children.default = () => children
    }
    else if (Array.isArray(children)) {
      cloned.children = children.map((child: any) => cloneTitle(child))
    }

    return cloned
  }
  return title
}

const MeasureRow = defineComponent<MeasureRowProps>({
  name: 'TableMeasureRow',
  props: ['prefixCls', 'onColumnResize', 'columnsKey', 'columns'] as any,
  setup(props) {
    const rowRef = ref<HTMLTableRowElement | null>(null)
    const { measureRowRender } = useInjectTableContext()
    return () => {
      // The row holds copies of the column titles, which may contain controls such as a
      // select-all checkbox. aria-hidden alone leaves those focusable; visibility: hidden
      // takes them out of the tab order while the row still lays out for measuring, and
      // inert also covers a title that sets visibility: visible on itself.
      const measureRow = (
        <tr
          aria-hidden="true"
          class={`${props.prefixCls}-measure-row`}
          style={{ height: 0, visibility: 'hidden' }}
          inert
          ref={rowRef}
        >
          <ResizeObserver.Collection
            onBatchResize={(infoList) => {
              if (isVisible(rowRef.value as any)) {
                infoList.forEach(({ data: columnKey, size }) => {
                  props.onColumnResize(columnKey, size.offsetWidth)
                })
              }
            }}
          >
            {props.columnsKey.map((columnKey) => {
              const column = props.columns.find(col => col.key === columnKey)
              const titleForMeasure = cloneTitle(column?.title)
              return (
                <MeasureCell
                  key={columnKey as any}
                  columnKey={columnKey}
                  onColumnResize={props.onColumnResize}
                  title={titleForMeasure}
                />
              )
            })}
          </ResizeObserver.Collection>
        </tr>
      )

      return typeof measureRowRender === 'function' ? measureRowRender(measureRow) : measureRow
    }
  },
})

export default MeasureRow

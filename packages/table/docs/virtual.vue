<script setup lang="ts">
import type { ColumnsType, Reference } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import { VirtualTable } from '../src'
import CellStrong from './parts/CellStrong.vue'
import FixedTallTitle from './parts/FixedTallTitle.vue'

interface RecordType {
  a: string
  b?: string
  c?: string
  d: number
  indexKey: string
}

const columns: ColumnsType = [
  { title: 'title1', dataIndex: 'a', key: 'a', width: 100, fixed: 'left' },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100, fixed: 'left', ellipsis: true },
  {
    title: 'title3',
    dataIndex: 'c',
    key: 'c',
    onCell: (_record, index = 0) => {
      if (index % 4 === 0) {
        return {
          rowSpan: 3,
        }
      }

      if (index % 4 === 3) {
        return {
          rowSpan: 1,
          colSpan: 3,
        }
      }

      return {
        rowSpan: 0,
      }
    },
  },
  {
    title: 'title4',
    key: 'd',
    children: [
      {
        title: 'title4-1',
        dataIndex: 'b',
        onCell: (_record, index = 0) => {
          if (index % 4 === 0) {
            return {
              colSpan: 3,
            }
          }

          if (index % 4 === 3) {
            return {
              colSpan: 0,
            }
          }

          return {}
        },
      },
      {
        title: 'title4-2',
        dataIndex: 'b',
        onCell: (_record, index = 0) => {
          if (index % 4 === 0 || index % 4 === 3) {
            return {
              colSpan: 0,
            }
          }

          return {}
        },
      },
    ],
  },
  {
    title: 'title6',
    dataIndex: 'b',
    key: 'f',
    onCell: (_record, index = 0) => {
      if (index % 4 === 0) {
        return {
          rowSpan: 0,
          colSpan: 0,
        }
      }

      if (index % 4 === 1) {
        return {
          rowSpan: 3,
        }
      }

      return {
        rowSpan: 0,
      }
    },
  },
  {
    title: () => createNode(FixedTallTitle),
    dataIndex: 'bk',
    key: 'g',
    render: value => createNode(CellStrong, () => ({ text: value })),
  },
  {
    title: 'title8',
    dataIndex: 'b',
    onCell: (_record, index = 0) => {
      console.log(index)
      if (index % 2 === 0) {
        return {
          rowSpan: 2,
          colSpan: 2,
        }
      }

      return {
        rowSpan: 0,
      }
    },
  },
  {
    title: 'title9 i',
    dataIndex: 'b',
    key: 'i',
    onCell: () => ({
      colSpan: 0,
    }),
  },
  { title: 'title10', dataIndex: 'b', key: 'j' },
  {
    title: 'title11',
    dataIndex: 'b',
    key: 'k',
    width: 50,
    fixed: 'right',
    onCell: (_record, index = 0) => ({
      rowSpan: index % 2 === 0 ? 2 : 0,
    }),
  },
  {
    title: 'title12',
    dataIndex: 'b',
    key: 'l',
    width: 100,
    fixed: 'right',
    onCell: () => ({}),
  },
]

function cleanOnCell(cols: any[] = []) {
  cols.forEach((col) => {
    delete col.onCell
    cleanOnCell(col.children)
  })
}
cleanOnCell(columns as any[])

const data: RecordType[] = Array.from({ length: 4 * 10000 }).fill(null).map((_, index) => ({
  a: `a${index}`,
  b: `b${index}`,
  c: `c${index}`,
  d: index,
  bk: 'Hello',
  indexKey: `${index}`,
}))

const tableRef = ref<Reference | null>(null)

const expandable = {
  expandedRowRender: () => 2333,
  columnWidth: 60,
  expandedRowClassName: () => 'good-one',
}

function getContainerWidth(ele: HTMLElement, width: number) {
  const body = ele.querySelector('.vc-table-tbody') as HTMLElement | null
  if (!body) {
    return width
  }
  const { borderInlineStartWidth } = getComputedStyle(body)
  const parsed = parseInt(borderInlineStartWidth, 10)
  return width - (Number.isNaN(parsed) ? 0 : parsed)
}
</script>

<template>
  <div :style="{ width: '800px', padding: '0 64px' }">
    <button @click="tableRef?.scrollTo({ top: 9999999999999 })">
      Scroll To End
    </button>
    <button @click="tableRef?.scrollTo({ top: 0 })">
      Scroll To Start
    </button>
    <button @click="tableRef?.scrollTo({ index: data.length - 1 })">
      Scroll To Key
    </button>
    <button @click="tableRef?.scrollTo({ index: 10, offset: -10 })">
      Scroll To Index 10 + Offset -10
    </button>
    <button @click="tableRef?.scrollTo({ key: '50', offset: -10 })">
      Scroll To Key 50 + Offset -10
    </button>
    <VirtualTable
      ref="tableRef"
      :style="{ marginTop: '16px' }"
      :columns="columns"
      :scroll="{ x: 1300, y: 200 }"
      :data="data"
      row-key="indexKey"
      :expandable="expandable"
      row-class-name="nice-try"
      :get-container-width="getContainerWidth"
    />
  </div>
</template>

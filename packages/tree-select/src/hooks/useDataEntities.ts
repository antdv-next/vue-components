import type { DataEntity, KeyEntities } from '@v-c/tree'
import type { Ref } from 'vue'
import type { DataNode, FieldNames, SafeKey } from '../interface'
import { convertDataToEntities } from '@v-c/tree/dist/utils/dataUtil.js'
import { warning } from '@v-c/util'
import { computed, toRef } from 'vue'
import { isNil } from '../utils/valueUtil'

export default function useDataEntities(
  treeData: Ref<DataNode[]>,
  fieldNames: Ref<FieldNames>,
): {
  valueEntities: Ref<Map<SafeKey, DataEntity>>
  keyEntities: Ref<KeyEntities>
} {
  const collection = computed<{ valueEntities: Map<SafeKey, DataEntity>, keyEntities: KeyEntities }>(() => {
    const mergedFieldNames = fieldNames.value as any

    return convertDataToEntities(treeData.value as any, {
      fieldNames: mergedFieldNames,
      initWrapper: (wrapper: any) => ({
        ...wrapper,
        valueEntities: new Map(),
      }),
      processEntity: (entity: DataEntity, wrapper: any) => {
        const val = (entity.node as any)[mergedFieldNames.value]

        // Check if exist same value
        if (process.env.NODE_ENV !== 'production') {
          const key = (entity.node as any).key

          warning(!isNil(val), 'TreeNode `value` is invalidate: undefined')
          warning(!wrapper.valueEntities.has(val), `Same \`value\` exist in the tree: ${val}`)
          warning(
            !key || String(key) === String(val),
            `\`key\` or \`value\` with TreeNode must be the same or you can remove one of them. key: ${key}, value: ${val}.`,
          )
        }

        wrapper.valueEntities.set(val, entity)
      },
    }) as any
  })

  return {
    valueEntities: toRef(() => collection.value.valueEntities),
    keyEntities: toRef(() => collection.value.keyEntities),
  }
}

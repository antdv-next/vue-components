import type { DataEntity, DataNode } from '@v-c/tree'
import type { Ref } from 'vue'
import type { DefaultOptionType, InternalFieldNames } from '../interface'
import { convertDataToEntities } from '@v-c/tree/dist/utils/dataUtil.js'
import { computed } from 'vue'
import { VALUE_SPLIT } from '../utils/commonUtil'

export interface OptionsInfo {
  keyEntities: Record<string, DataEntity>
  pathKeyEntities: Record<string, DataEntity>
}

export type GetEntities = () => OptionsInfo['pathKeyEntities']

/** Lazy parse options data into conduct-able info to avoid perf issue in single mode */
export default function useEntities(
  options: Ref<DefaultOptionType[]>,
  fieldNames: Ref<InternalFieldNames>,
) {
  const info = computed(() => {
    const mergedFieldNames = fieldNames.value

    return convertDataToEntities(options.value as DataNode[], {
      fieldNames: mergedFieldNames as any,
      initWrapper: wrapper => ({
        ...wrapper,
        pathKeyEntities: {},
      }),
      processEntity: (entity, wrapper) => {
        const pathKey = (entity.nodes as DefaultOptionType[])
          .map(node => (node as any)[mergedFieldNames.value])
          .join(VALUE_SPLIT)

        ;(wrapper as unknown as OptionsInfo).pathKeyEntities[pathKey] = entity

        // Overwrite origin key.
        // this is very hack but we need let conduct logic work with connect path
        entity.key = pathKey
      },
    }) as unknown as OptionsInfo
  })

  const getEntities: GetEntities = () => info.value.pathKeyEntities

  return getEntities
}

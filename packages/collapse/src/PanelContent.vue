<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { CollapsePanelProps } from './interface'
import { computed, toRaw } from 'vue'
import PanelBody from './PanelBody.vue'

defineOptions({ name: 'PanelContent', inheritAttrs: false })

const props = defineProps<
  Pick<CollapsePanelProps, 'prefixCls' | 'isActive' | 'forceRender' | 'id' | 'role' | 'children'> & {
    bodyClass?: string
    bodyStyle?: CSSProperties
    version?: unknown
  }
>()

// For what is only read to render, see `Panel.vue`
const rawProps = toRaw(props)
const getProps = () => rawProps

/** Stays once it is there. */
const rendered = computed<boolean>(prev => !!prev || !!props.isActive || !!props.forceRender)

function getClass() {
  const { prefixCls, isActive } = rawProps
  return `${prefixCls}-panel ${prefixCls}-panel-${isActive ? 'active' : 'inactive'}`
}
</script>

<template>
  <div
    v-if="rendered"
    :class="getClass()"
    :id="getProps().id"
    :role="getProps().role"
  >
    <PanelBody :body-class="getProps().bodyClass" :body-style="getProps().bodyStyle" :content="getProps().children" :version="getProps().version" />
  </div>
</template>

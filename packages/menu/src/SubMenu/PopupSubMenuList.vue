<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { MenuMode } from '../interface'
import { useInheritableContextProvider, useMenuContext } from '../context/MenuContext'
import SubMenuList from './SubMenuList.vue'

defineOptions({ name: 'PopupSubMenuList', inheritAttrs: false })

const props = defineProps<{
  id?: string
  mode: MenuMode
  classes?: Record<string, string>
  styles?: Record<string, CSSProperties>
  getChildren?: () => any[]
}>()

const menuContext = useMenuContext()

useInheritableContextProvider(() => ({
  classes: props.classes,
  styles: props.styles,
  mode: props.mode,
}))
</script>

<template>
  <SubMenuList :id="id" :get-children="getChildren" v-bind="$attrs" @keydown="menuContext?.onInternalKeyDown?.($event)">
    <slot />
  </SubMenuList>
</template>

<script setup lang="ts">
import Menu, { Divider, Item as MenuItem } from '@v-c/menu'
import { useTemplateRef } from 'vue'

const menu = useTemplateRef('menu')
// The dropdown calls this when the focus goes into it
defineExpose({ focus: (options?: FocusOptions) => menu.value?.focus(options) })
</script>

<template>
  <Menu ref="menu">
    <MenuItem key="0" disabled>
      disabled
    </MenuItem>
    <MenuItem key="1">
      one
    </MenuItem>
    <Divider />
    <MenuItem key="2">
      two
    </MenuItem>
  </Menu>
</template>

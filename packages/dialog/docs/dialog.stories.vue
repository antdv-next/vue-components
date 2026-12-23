<script setup lang="ts">
import AntDesign from './ant-design.vue'
import Basic from './basic.vue'
import Bootstrap from './bootstrap.vue'
import Drag from './drag.vue'
import DrawerAndDialog from './drawer-and-dialog.vue'
import Focus from './focus.vue'
import Inline from './inline.vue'
import Lifecycle from './lifecycle.vue'
import Nested from './nested.vue'
</script>

<template>
  <Story title="Dialog">
    <Variant title="AntDesign">
      <AntDesign />
    </Variant>
    <Variant title="Bootstrap">
      <Bootstrap />
    </Variant>
    <Variant title="Motion from the pointer, title, footer and close icon">
      <Basic />
    </Variant>
    <Variant title="forceRender and destroyOnHidden">
      <Lifecycle />
    </Variant>
    <Variant title="Nested">
      <Nested />
    </Variant>
    <Variant title="Focus">
      <Focus />
    </Variant>
    <Variant title="Moved by modalRender">
      <Drag />
    </Variant>
    <Variant title="In place">
      <Inline />
    </Variant>
    <Variant title="Drawer + Dialog">
      <DrawerAndDialog />
    </Variant>
  </Story>
</template>

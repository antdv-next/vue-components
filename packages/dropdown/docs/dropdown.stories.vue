<script setup lang="ts">
import Arrow from './arrow.vue'
import ContextMenu from './context-menu.vue'
import DropdownMenuWidth from './dropdown-menu-width.vue'
import Focus from './focus.vue'
import MultipleControlled from './multiple-controlled.vue'
import Multiple from './multiple.vue'
import OverlayCallback from './overlay-callback.vue'
import Placements from './placements.vue'
import Point from './point.vue'
import Simple from './simple.vue'
import WithMenu from './with-menu.vue'
import './assets/index.less'
</script>

<template>
  <Story title="Dropdown">
    <Variant title="arrow">
      <Arrow />
    </Variant>
    <Variant title="contextMenu">
      <ContextMenu />
    </Variant>
    <Variant title="dropdownMenuWidth">
      <DropdownMenuWidth />
    </Variant>
    <Variant title="multiple">
      <Multiple />
    </Variant>
    <Variant title="overlayCallback">
      <OverlayCallback />
    </Variant>
    <Variant title="simple">
      <Simple />
    </Variant>
    <Variant title="Actions, placements and arrow">
      <Placements />
    </Variant>
    <Variant title="Keyboard and focus">
      <Focus />
    </Variant>
    <Variant title="With a menu">
      <WithMenu />
    </Variant>
    <Variant title="At the pointer">
      <Point />
    </Variant>
    <Variant title="Multiple selection, controlled">
      <MultipleControlled />
    </Variant>
  </Story>
</template>

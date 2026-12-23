<script setup lang="ts">
import AnimatedHooks from './animated-hooks.vue'
import Animated from './animated.vue'
import Basic from './basic.vue'
import DynamicExtra from './dynamic-extra.vue'
import EditableMore from './editable-more.vue'
import Editable from './editable.vue'
import ExtraComponents from './extra-components.vue'
import Extra from './extra.vue'
import Indicator from './indicator.vue'
import Mix from './mix.vue'
import Overflow from './overflow.vue'
import PositionIndicator from './position-indicator.vue'
import Position from './position.vue'
import RenderTabBarDraggableSlot from './renderTabBar-draggable-slot.vue'
import RenderTabBarDraggable from './renderTabBar-draggable.vue'
import RenderTabBarSticky from './renderTabBar-sticky.vue'
import ScrollPosition from './scroll-position.vue'
import TabBarSlot from './tab-bar-slot.vue'
</script>

<template>
  <Story title="Tabs">
    <Variant title="Basic">
      <Basic />
    </Variant>

    <Variant title="Animated">
      <Animated />
    </Variant>

    <Variant title="DynamicExtra">
      <DynamicExtra />
    </Variant>

    <Variant title="Editable">
      <Editable />
    </Variant>

    <Variant title="Extra">
      <Extra />
    </Variant>

    <Variant title="Position">
      <Position />
    </Variant>

    <Variant title="Indicator">
      <Indicator />
    </Variant>

    <Variant title="Mix">
      <Mix />
    </Variant>

    <Variant title="Overflow">
      <Overflow />
    </Variant>

    <Variant title="RenderTabBar-Draggable-Slot">
      <RenderTabBarDraggableSlot />
    </Variant>

    <Variant title="RenderTabBar-Draggable">
      <RenderTabBarDraggable />
    </Variant>

    <Variant title="RenderTabBar-Sticky">
      <RenderTabBarSticky />
    </Variant>

    <Variant title="ScrollPosition">
      <ScrollPosition />
    </Variant>

    <Variant title="Positions, indicator and direction">
      <PositionIndicator />
    </Variant>

    <Variant title="Editable, with a menu for more">
      <EditableMore />
    </Variant>

    <Variant title="Extra content">
      <ExtraComponents />
    </Variant>

    <Variant title="Animated panels">
      <AnimatedHooks />
    </Variant>

    <Variant title="Tab bar from a slot">
      <TabBarSlot />
    </Variant>
  </Story>
</template>

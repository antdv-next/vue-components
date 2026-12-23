<script setup lang="ts">
import Actions from './actions.vue'
import AtPointer from './at-pointer.vue'
import BodyOverflow from './body-overflow.vue'
import Case from './case.vue'
import ClickNested from './click-nested.vue'
import Clip from './clip.vue'
import Container from './container.vue'
import ForceRender from './force-render.vue'
import Inside from './inside.vue'
import LargePopup from './large-popup.vue'
import Mobile from './mobile.vue'
import NestedActions from './nested-actions.vue'
import Nested from './nested.vue'
import Point from './point.vue'
import Portal from './portal.vue'
import ShadowChild from './shadow-child.vue'
import Shadow from './shadow.vue'
import Simple from './simple.vue'
import StaticScroll from './static-scroll.vue'
import Targets from './targets.vue'
import TwoButtons from './two-buttons.vue'
import Unique from './unique.vue'
import VisibleFallback from './visible-fallback.vue'
</script>

<template>
  <Story title="Trigger">
    <Variant title="Body Overflow">
      <BodyOverflow />
    </Variant>
    <Variant title="Case">
      <Case />
    </Variant>
    <Variant title="Click Nested">
      <ClickNested />
    </Variant>
    <Variant title="Clip">
      <Clip />
    </Variant>
    <Variant title="Container">
      <Container />
    </Variant>
    <Variant title="Inside">
      <Inside />
    </Variant>
    <Variant title="Large Popup">
      <LargePopup />
    </Variant>
    <Variant title="Mobile">
      <Mobile />
    </Variant>
    <Variant title="Nested">
      <Nested />
    </Variant>
    <Variant title="Point">
      <Point />
    </Variant>
    <Variant title="Portal">
      <Portal />
    </Variant>
    <Variant title="Shadow">
      <Shadow />
    </Variant>
    <Variant title="Shadow Child">
      <ShadowChild />
    </Variant>
    <Variant title="Simple">
      <Simple />
    </Variant>
    <Variant title="Static Scroll">
      <StaticScroll />
    </Variant>
    <Variant title="Two Buttons Unique">
      <TwoButtons />
    </Variant>
    <Variant title="Visible Fallback">
      <VisibleFallback />
    </Variant>
    <Variant title="Actions, placements and arrow">
      <Actions />
    </Variant>
    <Variant title="Nested, hover or click">
      <NestedActions />
    </Variant>
    <Variant title="At the pointer">
      <AtPointer />
    </Variant>
    <Variant title="One popup for several targets">
      <Unique />
    </Variant>
    <Variant title="Container, forceRender and stretch">
      <ForceRender />
    </Variant>
    <Variant title="Component as target, target slot">
      <Targets />
    </Variant>
  </Story>
</template>

<script setup lang="ts">
import Basic from './basic.vue'
import EndlessScrolling from './endless-scrolling.vue'
import Endless from './endless.vue'
import GroupToggle from './group-toggle.vue'
import Group from './group.vue'
import Horizontal from './horizontal.vue'
import LoadOnDemand from './load-on-demand.vue'
import NoVirtual from './no-virtual.vue'
import Rtl from './rtl.vue'
import ScrollToRow from './scroll-to-row.vue'
import ScrollTo from './scroll-to.vue'
import SemanticItems from './semantic-items.vue'
import Semantic from './semantic.vue'
import './assets/index.less'
</script>

<template>
  <Story title="Listy">
    <Variant title="Basic">
      <Basic />
    </Variant>
    <Variant title="Endless Scrolling">
      <EndlessScrolling />
    </Variant>
    <Variant title="Group">
      <Group />
    </Variant>
    <Variant title="Load On Demand">
      <LoadOnDemand />
    </Variant>
    <Variant title="No Virtual">
      <NoVirtual />
    </Variant>
    <Variant title="RTL">
      <Rtl />
    </Variant>
    <Variant title="Scroll To">
      <ScrollTo />
    </Variant>
    <Variant title="Semantic">
      <Semantic />
    </Variant>
    <Variant title="Scroll to a row">
      <ScrollToRow />
    </Variant>
    <Variant title="groups">
      <GroupToggle />
    </Variant>
    <Variant title="endless">
      <Endless />
    </Variant>
    <Variant title="horizontal">
      <Horizontal />
    </Variant>
    <Variant title="Semantic, changing items">
      <SemanticItems />
    </Variant>
  </Story>
</template>

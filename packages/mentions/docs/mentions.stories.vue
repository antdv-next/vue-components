<script setup lang="ts">
import AllowClear from './allow-clear.vue'
import Basic from './basic.vue'
import Controlled from './controlled.vue'
import Custom from './custom.vue'
import Debug from './debug.vue'
import Dynamic from './dynamic.vue'
import Events from './events.vue'
import Filter from './filter.vue'
import LongList from './long-list.vue'
import MultiplePrefix from './multiple-prefix.vue'
import OnScroll from './on-scroll.vue'
import Placements from './placements.vue'
import PrefixAndSplit from './prefix-and-split.vue'
import Split from './split.vue'
import Textarea from './textarea.vue'

import './assets/index.less'
</script>

<template>
  <Story title="Mentions">
    <Variant title="basic">
      <Basic />
    </Variant>
    <Variant title="allow-clear">
      <AllowClear />
    </Variant>
    <Variant title="filter">
      <Filter />
    </Variant>
    <Variant title="split">
      <Split />
    </Variant>
    <Variant title="multiple-prefix">
      <MultiplePrefix />
    </Variant>
    <Variant title="dynamic">
      <Dynamic />
    </Variant>
    <Variant title="on-scroll">
      <OnScroll />
    </Variant>
    <Variant title="textarea">
      <Textarea />
    </Variant>
    <Variant title="debug">
      <Debug />
    </Variant>
    <Variant title="Events">
      <Events />
    </Variant>
    <Variant title="Controlled, clear and suffix">
      <Controlled />
    </Variant>
    <Variant title="Prefix, split and validateSearch">
      <PrefixAndSplit />
    </Variant>
    <Variant title="Placement, direction and motion">
      <Placements />
    </Variant>
    <Variant title="Custom content">
      <Custom />
    </Variant>
    <Variant title="Open with a long list">
      <LongList />
    </Variant>
  </Story>
</template>

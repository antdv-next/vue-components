<script setup lang="ts">
import type { TrackProps } from './interface'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import { computed } from 'vue'
import useTrackSlides from './hooks/useTrackSlides'

defineOptions({ name: 'Track' })

const props = withDefaults(defineProps<TrackProps>(), {
  fade: undefined,
  infinite: undefined,
  centerMode: undefined,
  lazyLoad: undefined,
  rtl: undefined,
  vertical: undefined,
  variableWidth: undefined,
  unslick: undefined,
  useCSS: undefined,
})

const { slides, renderSlides } = useTrackSlides(props)

/** For the content of an item. With `variableWidth` it has a width of its own. */
const contentProps = computed(() => ({
  tabindex: -1,
  style: props.variableWidth
    ? { display: 'inline-block' }
    : { width: `${100 / (props.slidesPerRow || 1)}%`, display: 'inline-block' },
}))

function setRef(el: any) {
  const { nodeRef } = props
  if (nodeRef) {
    nodeRef.value = el
  }
}
</script>

<template>
  <div
    :ref="setRef"
    class="slick-track"
    :style="trackStyle"
    @mouseenter="onMouseEnter?.($event)"
    @mouseover="onMouseOver?.($event)"
    @mouseleave="onMouseLeave?.($event)"
  >
    <component :is="renderSlides()" v-if="renderSlides" />
    <template v-else>
      <div
        v-for="slide in slides"
        :key="slide.key"
        :data-index="slide.position"
        :class="slide.getClass()"
        tabindex="-1"
        :aria-hidden="slide.isHidden()"
        :style="slide.getStyle()"
        @click="slide.onClick()"
      >
        <template v-if="slide.isLoaded()">
          <div v-for="(row, i) in slide.rows" :key="i">
            <SlotTarget v-for="cell in row" :key="cell.index" :bind="contentProps">
              <slot :item="cell.item" :index="cell.index" :cloned="slide.cloned" />
            </SlotTarget>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>

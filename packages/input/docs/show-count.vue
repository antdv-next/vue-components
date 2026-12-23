<script setup lang="ts">
import Input from '../src'

const sharedHeadStyle = {
  margin: 0,
  padding: 0,
}

interface Segment { segment: string, index: number }

// `Intl.Segmenter` is not in the types of the ES version in use
const getSegments = (val: string): Segment[] => [...new (Intl as any).Segmenter().segment(val)]

const strategy = (val: string) => getSegments(val).length

function exceedFormatter(val: string, { max }: { max: number }) {
  return getSegments(val)
    .filter(seg => seg.index + seg.segment.length <= max)
    .map(seg => seg.segment)
    .join('')
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; align-items: start">
    <h3 :style="sharedHeadStyle">
      Native
    </h3>
    <Input prefix-cls="vc-input" show-count default-value="👨‍👩‍👧‍👦" />
    <Input prefix-cls="vc-input" show-count default-value="👨‍👩‍👧‍👦" :max-length="20" />
    <h3 :style="sharedHeadStyle">
      Count
    </h3>
    <h4 :style="sharedHeadStyle">
      Only Max
    </h4>
    <Input
      placeholder="count.max"
      prefix-cls="vc-input"
      default-value="🔥"
      :count="{ show: true, max: 5 }"
    />
    <h4 :style="sharedHeadStyle">
      Customize strategy
    </h4>
    <Input
      placeholder="Emoji count 1"
      prefix-cls="vc-input"
      default-value="🔥"
      :count="{ show: true, max: 5, strategy }"
    />
    <h4 :style="sharedHeadStyle">
      Customize exceedFormatter
    </h4>

    <Input
      placeholder="Emoji count 1"
      prefix-cls="vc-input"
      default-value="🔥"
      :count="{ show: true, max: 5, exceedFormatter }"
    />
  </div>
</template>

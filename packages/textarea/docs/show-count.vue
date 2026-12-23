<script setup lang="ts">
import Textarea from '../src'
import './assets/index.less'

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
    <Textarea prefix-cls="vc-textarea" show-count default-value="👨‍👩‍👧‍👦" />
    <Textarea prefix-cls="vc-textarea" show-count default-value="👨‍👩‍👧‍👦" :max-length="20" />
    <Textarea
      prefix-cls="vc-textarea"
      default-value="🔥"
      :count="{ show: true, max: 5 }"
      placeholder="count.max"
    />
    <Textarea
      prefix-cls="vc-textarea"
      default-value="🔥"
      :count="{ show: true, max: 5, strategy }"
      placeholder="Emoji count 1"
    />
    <Textarea
      prefix-cls="vc-textarea"
      default-value="🔥"
      :count="{ show: true, max: 5, exceedFormatter }"
      placeholder="Emoji count 1"
    />
  </div>
</template>

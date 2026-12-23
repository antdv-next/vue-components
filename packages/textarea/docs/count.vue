<script setup lang="ts">
import TextArea from '../src'

const words = ({ value }: { value: string }) => `${value.split(/\s+/).filter(Boolean).length} words`
const cut = (text: string, { max }: { max: number }) => [...text].slice(0, max).join('')
</script>

<template>
  <p><TextArea default-value="show count" show-count :max-length="20" /></p>
  <p><TextArea default-value="counts the words" :show-count="{ formatter: words }" /></p>
  <p>
    <TextArea
      default-value="cut at 12"
      :count="{ show: true, max: 12, strategy: (text: string) => [...text].length, exceedFormatter: cut }"
    />
  </p>
</template>

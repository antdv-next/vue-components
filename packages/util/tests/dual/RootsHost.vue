<script setup lang="ts">
import SlotRoot from '../../src/SlotRoot'
import Child from './Child.vue'

defineProps<{ kind: string, tag?: string, onRoot: (root: any, key: PropertyKey, exposed?: any) => void }>()
</script>

<template>
  <div>
    <SlotRoot :on-root="onRoot">
      <template v-if="kind === 'teleport'">
        <Teleport to="body">
          <u class="teleported" />
        </Teleport>
        <b />
      </template>
      <Child v-else-if="kind === 'component'" :tag="tag" />
      <p v-else-if="kind === 'p'" />
    </SlotRoot>
  </div>
</template>

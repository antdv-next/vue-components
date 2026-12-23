<script setup lang="ts">
import { ref, watch } from 'vue'
import ShadowChild from './shadow-child.vue'

const wrapperHost = ref<HTMLElement>()
const host = ref<HTMLElement>()
const wrapperShadowRoot = ref<ShadowRoot>()
const shadowRoot = ref<ShadowRoot>()

const options: ShadowRootInit = { mode: 'open', delegatesFocus: false }

watch(wrapperHost, element => wrapperShadowRoot.value = element?.attachShadow(options))
watch(host, element => shadowRoot.value = element?.attachShadow(options))
</script>

<template>
  <div>shadow demo</div>
  <Teleport to="body">
    <div ref="wrapperHost">
      wrapper host
    </div>
  </Teleport>
  <Teleport v-if="wrapperShadowRoot" :to="wrapperShadowRoot">
    <div ref="host" style="background: rgba(255, 0, 0, 0.1)" />
  </Teleport>
  <Teleport v-if="shadowRoot" :to="shadowRoot">
    <div id="popup-container">
      <ShadowChild />
    </div>
  </Teleport>
</template>

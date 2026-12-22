<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import StageFrame from './StageFrame.vue'

type Mode = 'vdom' | 'vapor' | 'both'

// Only the paths are used. The stories themselves are loaded by the stages.
const stories = Object.keys(import.meta.glob('../../packages/*/docs/**/*.stories.vue')).map((path) => {
  const id = path.slice('../../packages/'.length, -'.stories.vue'.length)
  const pkg = id.split('/')[0]
  const file = id.split('/').pop()!
  return { id, pkg, label: file === pkg ? pkg : `${pkg} / ${file}`, vapor: __VAPOR_PACKAGES__.includes(pkg) }
})

const modes: { value: Mode, label: string }[] = [
  { value: 'vdom', label: 'VDOM' },
  { value: 'vapor', label: 'Vapor' },
  { value: 'both', label: 'Side by side' },
]

function readHash() {
  const params = new URLSearchParams(location.hash.slice(1))
  const story = stories.find(item => item.id === params.get('story'))
  return {
    story: story ?? stories.find(item => item.vapor) ?? stories[0],
    variant: Number(params.get('variant') ?? 0),
    mode: modes.find(item => item.value === params.get('mode'))?.value ?? 'both',
  }
}

const initial = readHash()
const story = ref(initial.story)
const variant = ref(initial.variant)
const mode = ref<Mode>(initial.mode)
const variants = ref<string[]>([])
const keyword = ref('')

const filtered = computed(() => {
  const search = keyword.value.trim().toLowerCase()
  return stories.filter(item => item.label.toLowerCase().includes(search))
})
const shownMode = computed(() => story.value.vapor ? mode.value : 'vdom')

function selectStory(item: typeof stories[number]) {
  if (item.id === story.value.id)
    return
  story.value = item
  variant.value = 0
  variants.value = []
}

function onHashChange() {
  const next = readHash()
  selectStory(next.story)
  variant.value = next.variant
  mode.value = next.mode
}
window.addEventListener('hashchange', onHashChange)

watchEffect(() => {
  const params = new URLSearchParams({ story: story.value.id, variant: `${variant.value}`, mode: mode.value })
  history.replaceState(null, '', `#${params}`)
  document.title = `${story.value.label} · @v-c playground`
})
</script>

<template>
  <div class="layout">
    <nav class="sidebar" aria-label="Stories">
      <input v-model="keyword" class="search" type="search" placeholder="Search" aria-label="Search stories">
      <ul class="stories">
        <li v-for="item in filtered" :key="item.id">
          <button class="story" :aria-current="item.id === story.id ? 'page' : undefined" @click="selectStory(item)">
            {{ item.label }}
            <span v-if="item.vapor" class="badge">vapor</span>
          </button>
          <ul v-if="item.id === story.id && variants.length" class="variants">
            <li v-for="(title, index) in variants" :key="index">
              <button class="variant" :aria-current="index === variant ? 'true' : undefined" @click="variant = index">
                {{ title }}
              </button>
            </li>
          </ul>
        </li>
      </ul>
    </nav>

    <main class="main">
      <header class="toolbar">
        <strong>{{ story.label }}</strong>
        <span class="variant-title">{{ variants[variant] }}</span>
        <span v-if="!story.vapor" class="hint">No ./vapor entry yet</span>
        <div v-else class="modes" role="group" aria-label="Rendering mode">
          <button v-for="item in modes" :key="item.value" :aria-pressed="mode === item.value" @click="mode = item.value">
            {{ item.label }}
          </button>
        </div>
      </header>
      <div class="stages">
        <StageFrame
          v-if="shownMode !== 'vapor'"
          base="/"
          label="Vue 3.5 · VDOM"
          :story="story.id"
          :variant="variant"
          @variants="variants = $event"
        />
        <StageFrame
          v-if="shownMode !== 'vdom'"
          base="/vapor/"
          label="Vue 3.6 · Vapor"
          :story="story.id"
          :variant="variant"
          @variants="variants = $event"
        />
      </div>
    </main>
  </div>
</template>

<style>
body {
  margin: 0;
  color: #1f2328;
  font: 14px/1.5 system-ui, sans-serif;
}
button {
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
:focus-visible {
  outline: 2px solid #1677ff;
  outline-offset: -2px;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.layout {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  height: 100vh;
}
.sidebar {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid #e4e7eb;
  background: #f8f9fa;
}
.search {
  margin: 12px;
  padding: 6px 10px;
  border: 1px solid #d5d9de;
  border-radius: 6px;
  font: inherit;
}
.stories {
  overflow: auto;
  padding: 0 8px 12px;
}
.story,
.variant {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 5px 8px;
  border-radius: 6px;
  text-align: left;
}
.variant {
  padding-left: 20px;
  color: #59636e;
  font-size: 13px;
}
.story:hover,
.variant:hover {
  background: #eceff2;
}
.story[aria-current] {
  font-weight: 600;
}
.variant[aria-current] {
  background: #e6f0ff;
  color: #0958d9;
}
.badge {
  padding: 0 6px;
  border-radius: 8px;
  background: #dcf5e7;
  color: #0b6e3e;
  font-size: 11px;
  font-weight: 400;
}
.main {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.toolbar {
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 48px;
  padding: 0 16px;
  border-bottom: 1px solid #e4e7eb;
}
.variant-title,
.hint {
  color: #59636e;
}
.hint,
.modes {
  margin-left: auto;
}
.modes {
  display: flex;
  flex-shrink: 0;
  padding: 2px;
  border-radius: 8px;
  background: #eceff2;
}
.modes button {
  padding: 3px 10px;
  border-radius: 6px;
}
.modes button[aria-pressed='true'] {
  background: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 15%);
}
.stages {
  display: flex;
  flex: 1;
  min-height: 0;
}
</style>

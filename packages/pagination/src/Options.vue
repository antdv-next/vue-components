<script setup lang="ts">
import type { OptionsProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import { computed, nextTick, ref } from 'vue'

const props = withDefaults(defineProps<OptionsProps>(), {
  disabled: undefined,
  goButton: undefined,
})

const defaultPageSizeOptions = [10, 20, 50, 100]

const renderNode = useRenderNode()
const goInputText = ref('')

function getValidValue() {
  return !goInputText.value || Number.isNaN(goInputText.value)
    ? undefined
    : Number(goInputText.value)
}

function handleChange(e: Event) {
  const value = (e.target as HTMLInputElement).value
  if (/^\d*$/.test(value)) {
    goInputText.value = value
  }
}

function handleBlur(e: FocusEvent) {
  if (props.goButton || goInputText.value === '') {
    return
  }
  nextTick(() => {
    goInputText.value = ''
  })
  const relTarget = e.relatedTarget as HTMLInputElement | null

  if (
    relTarget?.closest?.(
      `.${props.rootPrefixCls}-item-link, .${props.rootPrefixCls}-item`,
    )
  ) {
    return
  }

  props.quickGo?.(getValidValue())
}

function go(e: any) {
  if (goInputText.value === '') {
    return
  }
  if (e.keyCode === KeyCode.ENTER || e.type === 'click') {
    nextTick(() => {
      goInputText.value = ''
    })
    props.quickGo?.(getValidValue())
  }
}

function getPageSizeOptions() {
  const pageSizeOptions = props.pageSizeOptions || defaultPageSizeOptions
  if (
    pageSizeOptions.some(
      option => option.toString() === props.pageSize.toString(),
    )
  ) {
    return pageSizeOptions
  }
  return pageSizeOptions
    .concat([props.pageSize])
    .sort((a, b) => {
      const numberA = Number.isNaN(Number(a)) ? 0 : Number(a)
      const numberB = Number.isNaN(Number(b)) ? 0 : Number(b)
      return numberA - numberB
    })
}

function mergeBuildOptionText(value: string | number) {
  const { buildOptionText, locale } = props
  return typeof buildOptionText === 'function'
    ? buildOptionText(value)
    : `${value} ${locale.items_per_page}`
}

const prefixCls = computed(() => `${props.rootPrefixCls}-options`)

// =========== size Changer ===========
const sizeOptions = computed(() => getPageSizeOptions().map(opt => ({
  label: mergeBuildOptionText(opt),
  value: opt,
})))

function onSizeChange(nextValue: string | number) {
  props.changeSize?.(Number(nextValue))
}

function changeSelect() {
  const { showSizeChanger, sizeChangerRender } = props
  if (!showSizeChanger || !sizeChangerRender) {
    return null
  }
  // Getters: in Vapor the function runs again, and makes new elements, for what it has read
  return sizeChangerRender({
    get 'disabled'() { return props.disabled as boolean },
    get 'size'() { return props.pageSize },
    onSizeChange,
    get 'aria-label'() { return props.locale.page_size as string },
    get 'className'() { return `${prefixCls.value}-size-changer` },
    get 'options'() { return sizeOptions.value },
  })
}
</script>

<template>
  <li v-if="showSizeChanger || quickGo" :class="prefixCls">
    <component :is="renderNode(changeSelect)" />
    <div v-if="quickGo" :class="`${prefixCls}-quick-jumper`">
      {{ locale.jump_to }}<input
        :disabled="disabled"
        type="text"
        :value="goInputText"
        :aria-label="locale.page"
        @input="handleChange"
        @keyup="go"
        @blur="handleBlur"
      >{{ locale.page }}<button
        v-if="goButton === true"
        type="button"
        :disabled="disabled"
        :class="`${prefixCls}-quick-jumper-button`"
        @click="go"
        @keyup="go"
      >
        {{ locale.jump_to_confirm }}
      </button>
      <span v-else-if="goButton" @click="go" @keyup="go"><component :is="renderNode(goButton)" /></span>
    </div>
  </li>
</template>

<script setup lang="ts">
import type { BaseInputProps, InputSlotProps } from './interface'
import { clsx, isVueRenderable, useAllowClear } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import { computed, shallowRef, toRaw, useAttrs } from 'vue'
import BaseInput from './BaseInput.vue'
import useInputNode from './hooks/useInputNode'
import { hasAddon, hasContent, hasPrefixSuffix } from './utils/commonUtils'

/**
 * How the field gets into the wrappers. `Input`, `TextArea` and `Mentions` all follow it:
 *
 * 1. **`input` slot, for fields of our own.** It gets `{ inputProps }`: what belongs on
 *    the field while there is no wrapper, i.e. the attributes of `BaseInput` with `class`
 *    and `style`, `classNames.variant` and `hidden`. With a wrapper it is empty. The field
 *    binds it itself, which works the same in both modes, for elements and components:
 *
 *        <BaseInput :value="value" :class="cls">
 *          <template #input="{ inputProps }">
 *            <ResizableTextArea v-bind="inputProps" :value="value" />
 *          </template>
 *        </BaseInput>
 *
 *    `value` is not in it. Whoever passes it to `BaseInput` has it at hand, and with it
 *    all the others would be applied again on every key press.
 *
 * 2. **`default` slot, for anyone else.** `value` and the props above are added to its
 *    single child, whatever it binds itself. In Vapor that only reaches the attributes
 *    of its root element, not the props of a component: use the `input` slot for one.
 *
 * `prefix`, `suffix`, `addonBefore`, `addonAfter` and `clearIcon` are slots as well, so
 * that a parent can hand on its own. A slot wins over the prop of that name.
 */
defineOptions({ name: 'BaseInput', inheritAttrs: false })

const props = withDefaults(defineProps<BaseInputProps>(), {
  prefix: undefined,
  suffix: undefined,
  addonBefore: undefined,
  addonAfter: undefined,
  allowClear: undefined,
  disabled: undefined,
  focused: undefined,
  readOnly: undefined,
  hidden: undefined,
})

const slots = defineSlots<{
  input?: (props: InputSlotProps) => any
  default?: () => any
  prefix?: () => any
  suffix?: () => any
  addonBefore?: () => any
  addonAfter?: () => any
  clearIcon?: () => any
}>()

const attrs = useAttrs()
const renderNode = useRenderNode()

// The Virtual DOM renders again for every changed prop anyway. Tracking what is only read for
// that would queue one more job per input each time. But what is in a component is rendered by
// that one, which only knows what it tracks. In Vapor there is nothing raw.
const rawProps = toRaw(props)
const getProps = () => rawProps === props || rawProps.components ? props : rawProps

const inputNode = useInputNode()

const containerRef = shallowRef<HTMLElement>()
function onInputClick(e: MouseEvent) {
  if (containerRef.value?.contains(e.target as Element)) {
    props.triggerFocus?.()
  }
}
const clearConfig = useAllowClear(() => props.allowClear)

// ======================== Ref ======================== //
const groupRef = shallowRef<HTMLElement>()
defineExpose({
  nativeElement: computed(() => groupRef.value || containerRef.value),
})

// ===================== Attributes ===================== //
// `className` and `style` are always on the root element
function getRootAttrs() {
  // Reading a key is what tracks `attrs` in the Virtual DOM, listing them is not
  const { class: _class, style: _style, ...rest } = attrs
  return { ...rest, hidden: getProps().hidden }
}
const getAffixAttrs = () => ({ ...getProps().dataAttrs?.affixWrapper, ...getRootAttrs() })

/** For the field without a wrapper, which is the root then. */
const bareInputProps = computed<Record<string, any>>(() => ({
  class: clsx(props.classNames?.variant, attrs.class as string) || undefined,
  style: attrs.style,
  ...getRootAttrs(),
}))
const wrappedInputProps = {}

/** For the child of the `default` slot in Vapor. */
const bareTargetProps = computed(() => ({ value: props.value, ...bareInputProps.value }))
const wrappedTargetProps = computed(() => ({ value: props.value }))

// ======================= Render ======================= //
// - Addons need another wrapper, for changing display:table to display:inline-block
//   and to put the style on. What is in the group is this component again, without addons.
// - rc-input#168: keep clear button reachable by keyboard.
// - Do not trigger onBlur when clear input:
//   https://github.com/ant-design/ant-design/issues/31200
function getClearIconClass() {
  const clearIconCls = `${getProps().prefixCls}-clear-icon`
  const needClear = !getProps().disabled && !getProps().readOnly && getProps().value
  return clsx(clearIconCls, getProps().classNames?.clear, {
    [`${clearIconCls}-hidden`]: !needClear,
    [`${clearIconCls}-has-suffix`]: hasContent(slots.suffix, getProps().suffix),
  })
}

function getAffixWrapperClass() {
  const { prefixCls, disabled, classNames } = getProps()
  const affixWrapperPrefixCls = `${prefixCls}-affix-wrapper`
  return clsx(
    affixWrapperPrefixCls,
    {
      [`${prefixCls}-disabled`]: disabled,
      [`${affixWrapperPrefixCls}-disabled`]: disabled, // Not used, but keep it
      [`${affixWrapperPrefixCls}-focused`]: getProps().focused, // Not used, but keep it
      [`${affixWrapperPrefixCls}-readonly`]: getProps().readOnly,
      [`${affixWrapperPrefixCls}-input-with-clear-btn`]: hasContent(slots.suffix, getProps().suffix) && !clearConfig.value.disabled && getProps().value,
    },
    classNames?.affixWrapper,
    classNames?.variant,
  )
}

function getGroupWrapperClass() {
  const groupWrapperCls = `${getProps().prefixCls}-group-wrapper`
  return clsx(groupWrapperCls, { [`${groupWrapperCls}-disabled`]: getProps().disabled }, getProps().classNames?.groupWrapper)
}

function getWrapperClass() {
  return clsx(`${getProps().prefixCls}-wrapper`, `${getProps().prefixCls}-group`, getProps().classNames?.wrapper)
}

function onClearClick(event: MouseEvent) {
  props.handleReset?.(event)
  props.onClear?.()
}
</script>

<template>
  <component
    :is="getProps().components?.groupWrapper || 'span'"
    v-if="hasAddon(getProps(), $slots)"
    ref="groupRef"
    :class="[getGroupWrapperClass(), $attrs.class]"
    :style="$attrs.style as any"
    v-bind="getRootAttrs()"
  >
    <component :is="getProps().components?.wrapper || 'span'" :class="getWrapperClass()">
      <component
        :is="getProps().components?.groupAddon || 'span'"
        v-if="hasContent($slots.addonBefore, getProps().addonBefore)"
        :class="`${getProps().prefixCls}-group-addon`"
      >
        <slot v-if="$slots.addonBefore" name="addonBefore" />
        <component :is="renderNode(getProps().addonBefore)" v-else />
      </component>
      <BaseInput
        :value="getProps().value"
        :prefix-cls="getProps().prefixCls"
        :disabled="getProps().disabled"
        :focused="getProps().focused"
        :trigger-focus="getProps().triggerFocus"
        :read-only="getProps().readOnly"
        :handle-reset="getProps().handleReset"
        :on-clear="getProps().onClear"
        :allow-clear="getProps().allowClear"
        :prefix="getProps().prefix"
        :suffix="getProps().suffix"
        :class-names="getProps().classNames"
        :styles="getProps().styles"
        :data-attrs="getProps().dataAttrs"
        :components="getProps().components"
      >
        <template v-if="$slots.input" #input="slotProps">
          <slot name="input" v-bind="slotProps" />
        </template>
        <template v-if="$slots.default" #default>
          <slot />
        </template>
        <template v-if="$slots.prefix" #prefix>
          <slot name="prefix" />
        </template>
        <template v-if="$slots.suffix" #suffix>
          <slot name="suffix" />
        </template>
        <template v-if="$slots.clearIcon" #clearIcon>
          <slot name="clearIcon" />
        </template>
      </BaseInput>
      <component
        :is="getProps().components?.groupAddon || 'span'"
        v-if="hasContent($slots.addonAfter, getProps().addonAfter)"
        :class="`${getProps().prefixCls}-group-addon`"
      >
        <slot v-if="$slots.addonAfter" name="addonAfter" />
        <component :is="renderNode(getProps().addonAfter)" v-else />
      </component>
    </component>
  </component>
  <component
    :is="getProps().components?.affixWrapper || 'span'"
    v-else-if="hasPrefixSuffix(getProps(), $slots)"
    ref="containerRef"
    :class="[getAffixWrapperClass(), $attrs.class]"
    :style="[getProps().styles?.affixWrapper, $attrs.style as any]"
    @click="onInputClick"
    v-bind="getAffixAttrs()"
  >
    <span
      v-if="hasContent($slots.prefix, getProps().prefix)"
      :class="[`${getProps().prefixCls}-prefix`, getProps().classNames?.prefix]"
      :style="getProps().styles?.prefix"
    >
      <slot v-if="$slots.prefix" name="prefix" />
      <component :is="renderNode(getProps().prefix)" v-else />
    </span>
    <slot v-if="!inputNode && $slots.input" name="input" :input-props="wrappedInputProps" />
    <component :is="inputNode.render($slots, getProps().value, wrappedInputProps)" v-else-if="inputNode" :key="inputNode.getKey()" />
    <SlotTarget v-else :bind="wrappedTargetProps">
      <slot />
    </SlotTarget>
    <span
      v-if="hasContent($slots.suffix, getProps().suffix) || !clearConfig.disabled"
      :class="[`${getProps().prefixCls}-suffix`, getProps().classNames?.suffix]"
      :style="getProps().styles?.suffix"
    >
      <button
        v-if="!clearConfig.disabled"
        type="button"
        :tabindex="clearConfig.tabIndex"
        :aria-label="clearConfig.label ?? 'Clear'"
        :class="getClearIconClass()"
        :style="getProps().styles?.clear"
        @click="onClearClick"
        @mousedown.prevent
      >
        <slot v-if="$slots.clearIcon" name="clearIcon" />
        <component :is="renderNode(isVueRenderable(clearConfig.clearIcon) ? clearConfig.clearIcon : '✖')" v-else />
      </button>
      <slot v-if="$slots.suffix" name="suffix" />
      <component :is="renderNode(getProps().suffix)" v-else />
    </span>
  </component>
  <component :is="inputNode.render($slots, getProps().value, bareInputProps)" v-else-if="inputNode" :key="inputNode.getKey()" />
  <slot v-else-if="$slots.input" name="input" :input-props="bareInputProps" />
  <SlotTarget v-else :bind="bareTargetProps">
    <slot />
  </SlotTarget>
</template>

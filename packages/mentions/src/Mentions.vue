<script setup lang="ts">
import type { HolderRef } from '@v-c/input'
import type { MentionsProps, MentionsRef } from './interface'
import { BaseInput } from '@v-c/input'
import { clsx, isVueRenderable, useAllowClear } from '@v-c/util'
import { useSlotData } from '@v-c/util/dist/hooks/useSlotData'
import pickDefined from '@v-c/util/dist/pickDefined'
import { shallowRef, toRaw, toRef, useAttrs, watch } from 'vue'
import InternalMentions from './InternalMentions.vue'
import { convertChildrenToData } from './legacyUtil'

defineOptions({ name: 'Mentions', inheritAttrs: false })

const props = withDefaults(defineProps<MentionsProps>(), {
  disabled: undefined,
  autoSize: undefined,
  allowClear: undefined,
  suffix: undefined,
  hidden: undefined,
  readOnly: undefined,
  autoFocus: undefined,
  changeOnComposing: undefined,
  silent: undefined,
  filterOption: undefined,
  notFoundContent: undefined,
})

const slots = defineSlots<{
  /** Options, in the Virtual DOM only */
  default?: () => any
}>()

const attrs = useAttrs()

const clearConfig = useAllowClear(() => props.allowClear)
const hasSuffix = toRef(() => isVueRenderable(props.suffix) || !clearConfig.value.disabled)

const holderRef = shallowRef<HolderRef>()
const containerRef = shallowRef<HTMLDivElement>()
const mentionRef = shallowRef<Pick<MentionsRef, 'focus' | 'blur' | 'textarea'>>()

const mergedValue = shallowRef(props.value ?? props.defaultValue ?? '')
watch(() => props.value, () => {
  mergedValue.value = props.value ?? ''
})
function setMergedValue(value: string) {
  mergedValue.value = value
}

function triggerChange(nextValue: string) {
  setMergedValue(nextValue)
  props.onChange?.(nextValue)
}

function handleReset() {
  triggerChange('')
}

defineExpose({
  focus: () => mentionRef.value?.focus?.(),
  blur: () => mentionRef.value?.blur?.(),
  textarea: toRef(() => mentionRef.value?.textarea || null),
  nativeElement: toRef(() => holderRef.value?.nativeElement || containerRef.value),
})

const slotOptions = useSlotData(slots, convertChildrenToData)

// ============================== Render ==============================
// The Virtual DOM renders again for every changed prop anyway, and tracking them would queue
// one more job each time. In Vapor there is nothing raw, and this is `props`.
const rawProps = toRaw(props)

const getPrefixCls = () => rawProps.prefixCls ?? 'vc-mentions'

/** The classes are doubled, which is how they have always been. */
function getRootClass() {
  const { classNames, className } = rawProps
  const attrClass = attrs.class as string
  return clsx(getPrefixCls(), classNames?.mentions, className, attrClass, classNames?.variant, getPrefixCls(), className, attrClass)
}

/** What stays here, or is bound in the template. */
const OWN_PROPS = ['prefixCls', 'className', 'suffix', 'allowClear', 'onClear', 'value', 'defaultValue', 'onChange']

// The slot of `BaseInput` has a `v-if` that is always true, as Vue then renders it each time this
// component is. Otherwise it would only follow what it tracks, which `rawProps` is not.
function getInternalProps() {
  // Vue misses that a key is gone when another one comes as `undefined`, so attributes are cleaned too
  const internalProps: Record<string, any> = pickDefined({ ...attrs })
  // Own props are not even read: for `value`, that would do all of this again on every key press in Vapor
  Object.keys(rawProps).forEach((key) => {
    const value = OWN_PROPS.includes(key) ? undefined : rawProps[key as keyof MentionsProps]
    if (value !== undefined) {
      internalProps[key] = value
    }
  })
  internalProps.prefixCls = getPrefixCls()
  return internalProps
}
</script>

<template>
  <div v-if="!hasSuffix" ref="containerRef" :class="getRootClass()" :style="[$attrs.style as any]">
    <InternalMentions
      v-bind="getInternalProps()"
      ref="mentionRef"
      :value="mergedValue"
      :slot-options="slotOptions"
      :on-change="triggerChange"
    />
  </div>
  <BaseInput
    v-else
    ref="holderRef"
    :suffix="rawProps.suffix"
    :prefix-cls="getPrefixCls()"
    :value="mergedValue"
    :allow-clear="rawProps.allowClear"
    :handle-reset="handleReset"
    :class="clsx(getPrefixCls(), rawProps.className, $attrs.class as string, `${getPrefixCls()}-has-suffix`)"
    :style="[$attrs.style as any]"
    :class-names="rawProps.classNames"
    :styles="rawProps.styles as any"
    :disabled="rawProps.disabled"
    :on-clear="rawProps.onClear"
  >
    <template v-if="hasSuffix" #input>
      <InternalMentions
        v-bind="getInternalProps()"
        ref="mentionRef"
        :value="mergedValue"
        :slot-options="slotOptions"
        :on-change="triggerChange"
      />
    </template>
  </BaseInput>
</template>

<script setup lang="ts">
import type { FooterProps } from './interface'
import { clsx } from '@v-c/util'
import { toRef } from 'vue'
import useTimeInfo from '../../hooks/useTimeInfo'
import { usePickerContext } from '../context'
import trackOpen from './trackOpen'
import useExtraNode from './useExtraNode'

defineOptions({ name: 'Footer', inheritAttrs: false })

const props = defineProps<FooterProps>()

const pickerCtx = usePickerContext()

// >>> Now
// rc-picker evaluates `getNow()` on every render. A `computed` has no reactive dependency
// on the clock and would cache the first value for the lifetime of the popup, so read it fresh.
const getNow = () => props.state.generateConfig!.getNow()

const [getValidTime] = useTimeInfo(
  toRef(() => props.state.generateConfig!),
  toRef(() => props.state.showTime ?? undefined),
)

function isNowDisabled(now: any) {
  return !!props.state.disabledDate(now, {
    type: props.state.mode,
  })
}

function isNowButtonDisabled() {
  // As fresh as the last opening
  void props.state.open
  return isNowDisabled(getNow())
}

function onInternalNow() {
  const now = getNow()
  if (!isNowDisabled(now)) {
    const validateNow = getValidTime(now, now)
    props.state.onNow(validateNow)
  }
}

function isNowShown() {
  return props.state.showNow && !props.state.multiple
}

// ======================== Extra =========================
const extra = useExtraNode(() => {
  trackOpen(props.state)
  return props.state.renderExtraFooter?.(props.state.mode)
})

// ======================== Ranges ========================
// `type` is a native `button` attribute. Custom components (e.g. antdv-next Button) use `type`
// as their own variant prop, so only pass it when the intrinsic element is rendered.
const customButton = (component: any) => component === 'button' ? undefined : component
const nowButton = toRef(() => customButton(pickerCtx.value.nowButton))
const okButton = toRef(() => customButton(pickerCtx.value.okButton || pickerCtx.value.button))

const nowText = toRef(() => {
  const { locale } = pickerCtx.value
  return props.state.internalMode === 'date' ? locale.today : locale.now
})
</script>

<template>
  <div
    v-if="extra.render() || isNowShown() || state.needConfirm"
    :class="clsx(`${pickerCtx.prefixCls}-footer`, pickerCtx.classNames.popup?.footer)"
    :style="pickerCtx.styles.popup?.footer"
  >
    <div v-if="extra.isShown()" :class="`${pickerCtx.prefixCls}-footer-extra`">
      <component :is="extra.getNode()" />
    </div>
    <div v-if="isNowShown() || state.needConfirm" :class="`${pickerCtx.prefixCls}-ranges`">
      <template v-if="isNowShown()">
        <component
          :is="nowButton"
          v-if="nowButton"
          :class="`${pickerCtx.prefixCls}-now`"
          :disabled="isNowButtonDisabled()"
          @click="onInternalNow"
        >
          {{ nowText }}
        </component>
        <button
          v-else
          type="button"
          :class="`${pickerCtx.prefixCls}-now`"
          :disabled="isNowButtonDisabled()"
          @click="onInternalNow"
        >
          {{ nowText }}
        </button>
      </template>
      <template v-if="state.needConfirm">
        <component
          :is="okButton"
          v-if="okButton"
          :disabled="invalid"
          :class="`${pickerCtx.prefixCls}-ok`"
          @click="onSubmit()"
        >
          {{ pickerCtx.locale.ok }}
        </component>
        <button
          v-else
          type="button"
          :disabled="invalid"
          :class="`${pickerCtx.prefixCls}-ok`"
          @click="onSubmit()"
        >
          {{ pickerCtx.locale.ok }}
        </button>
      </template>
    </div>
  </div>
</template>

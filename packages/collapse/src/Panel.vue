<script setup lang="ts">
import type { TransitionProps } from 'vue'
import type { CollapsePanelProps } from './interface'
import { clsx, isNonNullable } from '@v-c/util'
import useId from '@v-c/util/dist/hooks/useId'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import omit from '@v-c/util/dist/omit'
import { computed, ref, toRaw, useAttrs } from 'vue'
import isPersisted from './hooks/isPersisted'
import { useBodyVersion } from './hooks/useContentVersion'
import useIconNode from './hooks/useIconNode'
import PanelContent from './PanelContent.vue'

defineOptions({ name: 'CollapsePanel', inheritAttrs: false })

const props = withDefaults(defineProps<CollapsePanelProps>(), {
  header: undefined,
  showArrow: true,
  classNames: () => ({}),
  styles: () => ({}),
  isActive: undefined,
  destroyOnHidden: undefined,
  accordion: undefined,
  forceRender: undefined,
  extra: undefined,
  children: undefined,
})

const attrs = useAttrs()
const renderNode = useRenderNode()

// For what is only read to render, which the Virtual DOM does for every changed prop anyway. The
// content is in the slot of `Transition`, which only knows what it tracks: `props` there.
// In Vapor there is nothing raw. A function, as the template would ask the props if they are a ref.
const rawProps = toRaw(props)
const getProps = () => rawProps

const isDisabled = () => props.collapsible === 'disabled'
const refWrapper = ref<HTMLDivElement>()
const panelId = useId()
const ifExtraExist = () => isNonNullable(rawProps.extra) && typeof rawProps.extra !== 'boolean'

const collapsibleProps = computed(() => {
  return {
    'onClick': () => {
      props.onItemClick?.(props.panelKey!)
    },
    'onKeydown': (e: KeyboardEvent) => {
      if (isDisabled() || e.target !== e.currentTarget) {
        return
      }
      // A held key fires repeated keydown events; only the initial press should toggle
      if (
        e.key === 'Enter'
        || e.keyCode === KeyCode.ENTER
        || e.which === KeyCode.ENTER
      ) {
        if (!e.repeat) {
          props.onItemClick?.(props.panelKey!)
        }
      }
      else if (e.key === ' ') {
        // Keep preventing page scroll while space is held down
        e.preventDefault()
        if (!e.repeat) {
          props.onItemClick?.(props.panelKey!)
        }
      }
    },
    'role': props.accordion ? 'tab' : 'button',
    'aria-expanded': props.isActive,
    // The panel content is not mounted while collapsed, so only reference it when expanded
    'aria-controls': props.isActive ? panelId : undefined,
    'aria-disabled': isDisabled(),
    'tabIndex': isDisabled() ? -1 : 0,
  }
})

defineExpose({
  ref: refWrapper,
})

/** The header is the trigger, unless `collapsible` leaves that to the parts in it. */
const isPartTrigger = () => rawProps.collapsible === 'header' || rawProps.collapsible === 'icon'

function getClass() {
  const { prefixCls, isActive, class: className } = rawProps
  return clsx(
    `${prefixCls}-item`,
    isActive && `${prefixCls}-item-active`,
    isDisabled() && `${prefixCls}-item-disabled`,
    className,
  )
}

function getHeaderClass() {
  const { prefixCls, headerClass, collapsible, classNames } = rawProps
  return clsx(
    headerClass,
    `${prefixCls}-header`,
    collapsible && `${prefixCls}-collapsible-${collapsible}`,
    classNames.header,
  )
}

const ROOT_PROPS = ['id', 'style', 'role']

// Not a computed: Vue only tracks the `attrs` that are there to be read, so it would miss the first one
function getRootProps() {
  const rootProps: Record<string, any> = {}
  // In the order they were passed. It is slow to list the props of Vapor.
  for (const key of rawProps === props ? ROOT_PROPS : Object.keys(rawProps)) {
    const value = ROOT_PROPS.includes(key) ? rawProps[key as keyof CollapsePanelProps] : undefined
    if (value !== undefined)
      rootProps[key] = value
  }
  return Object.assign(rootProps, omit(attrs as any, ['class', 'contentVersion']))
}

// ======================== Nodes =======================
const { hasIcon, getIcon } = useIconNode(() => props.expandIcon!(props))
const bodyVersion = useBodyVersion(props, attrs)

const transitionProps = computed<TransitionProps>(() => ({
  appear: false,
  persisted: isPersisted(props),
  ...props.openMotion,
}))
</script>

<template>
  <div v-bind="getRootProps()" ref="refWrapper" :class="getClass()">
    <div :class="getHeaderClass()" :style="getProps().styles.header" v-bind="isPartTrigger() ? {} : collapsibleProps">
      <div
        v-if="getProps().showArrow && (typeof getProps().expandIcon !== 'function' || hasIcon())"
        :class="clsx(`${getProps().prefixCls}-expand-icon`, getProps().classNames.icon)"
        :style="getProps().styles.icon"
        v-bind="isPartTrigger() ? collapsibleProps : {}"
      >
        <component :is="getIcon()" v-if="typeof getProps().expandIcon === 'function'" />
        <i v-else class="arrow" />
      </div>
      <span
        :class="clsx(`${getProps().prefixCls}-title`, getProps().classNames.title)"
        :style="getProps().styles.title"
        v-bind="getProps().collapsible === 'header' ? collapsibleProps : {}"
      >
        <component :is="renderNode(getProps().header)" />
      </span>
      <div v-if="ifExtraExist()" :class="`${getProps().prefixCls}-extra`">
        <component :is="renderNode(getProps().extra)" />
      </div>
    </div>

    <Transition v-bind="transitionProps">
      <PanelContent
        v-if="!destroyOnHidden || isActive"
        v-show="isActive"
        :id="panelId"
        :prefix-cls="prefixCls"
        :is-active="isActive"
        :force-render="forceRender"
        :role="accordion ? 'tabpanel' : undefined"
        :body-class="clsx(`${prefixCls}-body`, classNames.body)"
        :body-style="styles.body"
        :children="children"
        :version="bodyVersion"
      />
    </Transition>
  </div>
</template>

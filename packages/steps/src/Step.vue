<script setup lang="ts">
import type { RenderInfo, StepProps } from './interface'
import { clsx } from '@v-c/util'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isNonNullable, isVueRenderable } from '@v-c/util/dist/is'
import { mergeProps, toRaw } from 'vue'
import { useStepsContext } from './Context'
import useInfoItem from './hooks/useInfoItem'
import StepItem from './StepItem.vue'
import StepWrapper from './StepWrapper.vue'

defineOptions({ name: 'Step', inheritAttrs: false })

const props = withDefaults(defineProps<StepProps>(), {
  active: undefined,
  last: undefined,
  icon: undefined,
})

const stepsContext = useStepsContext()
const renderNode = useRenderNode()

// The Virtual DOM renders again for every changed prop anyway, so what is read only while
// rendering is not tracked as well. In Vapor there is nothing raw, and this is `props`.
const rawProps = toRaw(props)

// ========================== Data ==========================
const getInfoItem = useInfoItem(() => props.data)

// Read when it is used: in Vapor a render function runs again for whatever it has read,
// and what it returned before is replaced.
const renderInfo = {
  get item() {
    return getInfoItem()
  },
  get index() {
    return props.index
  },
  get active() {
    return props.active
  },
} as RenderInfo

// ========================= Click ==========================
const isClickable = () => !!(rawProps.onClick || rawProps.data.onClick) && !rawProps.data.disabled

function onItemClick(e: MouseEvent) {
  props.data.onClick?.(e)
  props.onClick?.(props.index)
}

function onItemKeydown(e: KeyboardEvent) {
  // Only handle keys pressed on the step itself. Events bubbling up from
  // nested focusable content (e.g. an `<input>` in the step content) must be
  // left untouched, otherwise Space / Enter would be swallowed there.
  if (e.target !== e.currentTarget) {
    return
  }
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    const target = e.currentTarget as HTMLElement
    target.click()
  }
}

const accessibilityProps = { role: 'button', tabindex: 0, onClick: onItemClick, onKeydown: onItemKeydown }

// ========================= Render =========================
function getItemAttrs() {
  const {
    onClick: _onClick,
    title,
    subTitle,
    content: _content,
    description: _description,
    disabled,
    icon,
    status,

    class: className,
    style,
    classNames: itemClassNames,
    styles: itemStyles,

    ...restItemProps
  } = rawProps.data
  const cls = `${rawProps.prefixCls}-item`

  return mergeProps(restItemProps, isClickable() ? accessibilityProps : {}, {
    class: clsx(
      cls,
      `${cls}-${status || 'wait'}`,
      isVueRenderable(icon) && `${cls}-custom`,
      rawProps.active && `${cls}-active`,
      disabled === true && `${cls}-disabled`,
      !isNonNullable(title) && !isNonNullable(subTitle) && `${cls}-empty-header`,
      className,
      rawProps.classNames?.item,
      itemClassNames?.root,
    ),
    style: {
      ...rawProps.styles?.item,
      ...itemStyles?.root,
      ...style,
    },
  })
}

function getWrapperProps() {
  // The slot of a component is rendered by that one, which only knows what it tracks
  const source = typeof stepsContext.value?.ItemComponent === 'string' ? rawProps : props
  return {
    itemCls: `${source.prefixCls}-item`,
    data: source.data,
    classNames: source.classNames,
    styles: source.styles,
    nextStatus: source.nextStatus,
    last: source.last,
    iconRender: source.iconRender,
    renderInfo,
  }
}

// Only here, and not for the step itself: the template does without this component
function renderItem() {
  const stepNode = createNode(StepItem, () => ({
    itemComponent: stepsContext.value?.ItemComponent,
    itemAttrs: getItemAttrs(),
    wrapperProps: getWrapperProps(),
    itemWrapperRender: props.itemWrapperRender,
  }))
  const renderedNode = props.itemRender?.(stepNode, renderInfo)
  return isVueRenderable(renderedNode) ? renderedNode : null
}

function renderWrapper() {
  return props.itemWrapperRender?.(createNode(StepWrapper, getWrapperProps))
}
</script>

<template>
  <component :is="renderNode(renderItem)" v-if="itemRender" />
  <component :is="stepsContext?.ItemComponent" v-else v-bind="getItemAttrs()">
    <component :is="renderNode(renderWrapper)" v-if="itemWrapperRender" />
    <StepWrapper v-else v-bind="getWrapperProps()" />
  </component>
</template>

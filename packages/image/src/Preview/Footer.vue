<script setup lang="ts">
import type { FooterProps, ToolbarRenderInfoType } from '../interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useElementNode from './useElementNode'

type OperationType
  = | 'prev'
    | 'next'
    | 'flipY'
    | 'flipX'
    | 'rotateLeft'
    | 'rotateRight'
    | 'zoomOut'
    | 'zoomIn'

interface RenderOperationParams {
  type: OperationType
  icon: () => any
  disabled?: () => boolean
  onClick: () => void
}

defineOptions({ name: 'ImagePreviewFooter' })

const props = defineProps<FooterProps>()

const renderNode = useRenderNode()
const createElementNode = useElementNode()

function renderOperation({ type, icon, disabled, onClick }: RenderOperationParams) {
  const onOperationClick = () => {
    if (!disabled?.()) {
      onClick()
    }
  }

  return createElementNode({
    tag: 'button',
    key: type,
    getProps: () => {
      const actionCls = `${props.prefixCls}-actions-action`
      const isDisabled = !!disabled?.()
      return {
        'type': 'button',
        'class': clsx(actionCls, `${actionCls}-${type}`, isDisabled && `${actionCls}-disabled`),
        'onClick': onOperationClick,
        'disabled': isDisabled,
        'aria-label': type,
      }
    },
    getContent: icon,
  })
}

// Read when they are used. In Vapor every one is a new element, and what a render function
// has read is what it runs again for.
const icons: ToolbarRenderInfoType['icons'] = {
  get prevIcon() {
    return props.showSwitch
      ? renderOperation({
          icon: () => props.icons?.prev ?? props.icons?.left,
          onClick: () => props.onActive(-1),
          type: 'prev',
          disabled: () => props.current === 0,
        })
      : undefined
  },
  get nextIcon() {
    return props.showSwitch
      ? renderOperation({
          icon: () => props.icons?.next ?? props.icons?.right,
          onClick: () => props.onActive(1),
          type: 'next',
          disabled: () => props.current === props.count - 1,
        })
      : undefined
  },
  get flipYIcon() {
    return renderOperation({
      icon: () => props.icons?.flipY,
      onClick: () => props.onFlipY(),
      type: 'flipY',
    })
  },
  get flipXIcon() {
    return renderOperation({
      icon: () => props.icons?.flipX,
      onClick: () => props.onFlipX(),
      type: 'flipX',
    })
  },
  get rotateLeftIcon() {
    return renderOperation({
      icon: () => props.icons?.rotateLeft,
      onClick: () => props.onRotateLeft(),
      type: 'rotateLeft',
    })
  },
  get rotateRightIcon() {
    return renderOperation({
      icon: () => props.icons?.rotateRight,
      onClick: () => props.onRotateRight(),
      type: 'rotateRight',
    })
  },
  get zoomOutIcon() {
    return renderOperation({
      icon: () => props.icons?.zoomOut,
      onClick: () => props.onZoomOut(),
      type: 'zoomOut',
      disabled: () => props.scale <= props.minScale,
    })
  },
  get zoomInIcon() {
    return renderOperation({
      icon: () => props.icons?.zoomIn,
      onClick: () => props.onZoomIn(),
      type: 'zoomIn',
      disabled: () => props.scale === props.maxScale,
    })
  },
}

const renderInfo: ToolbarRenderInfoType = {
  icons,
  get actions() {
    const { onActive, onFlipY, onFlipX, onRotateLeft, onRotateRight, onZoomOut, onZoomIn, onReset, onClose } = props
    return { onActive, onFlipY, onFlipX, onRotateLeft, onRotateRight, onZoomOut, onZoomIn, onReset, onClose }
  },
  get transform() { return props.transform },
  get current() { return props.current },
  get total() { return props.count },
  get image() { return props.image },
}

function renderActions() {
  const actionsNode = createElementNode({
    tag: 'div',
    getProps: () => ({
      class: clsx(`${props.prefixCls}-actions`, props.classNames.actions),
      style: props.styles.actions,
    }),
    getChildren: () => [
      icons.flipYIcon,
      icons.flipXIcon,
      icons.rotateLeftIcon,
      icons.rotateRightIcon,
      icons.zoomOutIcon,
      icons.zoomInIcon,
    ],
  })
  return props.actionsRender ? props.actionsRender(actionsNode, renderInfo) : actionsNode
}
</script>

<template>
  <div :class="clsx(`${prefixCls}-footer`, classNames.footer)" :style="styles.footer">
    <div v-if="showProgress" :class="`${prefixCls}-progress`">
      <component :is="renderNode(countRender, current + 1, count)" v-if="countRender" />
      <bdi v-else>{{ `${current + 1} / ${count}` }}</bdi>
    </div>
    <component :is="renderNode(renderActions)" />
  </div>
</template>

import type { Component } from 'vue'
import type { Status, StepsProps } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import StepIcon from './parts/StepIcon.vue'

export interface StepsIcons {
  finish?: Component
  error?: Component
}

export type DemoStepIcon = (info: { status: Status, node: any }) => any

export function createIconRender(options: {
  progressDot?: boolean
  icons?: StepsIcons
  stepIcon?: DemoStepIcon
} = {}): NonNullable<StepsProps['iconRender']> {
  const { progressDot, icons, stepIcon } = options

  return (_originNode, info) => {
    // Reads the item in the function for the props, so that the icon stays when it changes
    const createIcon = () => createNode(StepIcon, () => ({
      index: info.index,
      status: info.item.status,
      icon: info.item.icon,
      progressDot,
      icons,
    }))
    if (!stepIcon) {
      return createNode(info.components.Icon, undefined, { default: createIcon })
    }

    // Read here and not in the slot: this function runs again when the status changes, a slot does not in Vapor
    const status = info.item.status ?? 'wait'
    return createNode(info.components.Icon, undefined, {
      default: () => stepIcon({ status, node: createIcon() }),
    })
  }
}

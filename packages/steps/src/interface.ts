import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'

export type Status = 'error' | 'process' | 'finish' | 'wait'

export type SemanticName
  = | 'root'
    | 'item'
    | 'itemWrapper'
    | 'itemHeader'
    | 'itemTitle'
    | 'itemSubtitle'
    | 'itemSection'
    | 'itemContent'
    | 'itemIcon'
    | 'itemRail'

export type ItemSemanticName
  = | 'root'
    | 'wrapper'
    | 'header'
    | 'title'
    | 'subtitle'
    | 'section'
    | 'content'
    | 'icon'
    | 'rail'

export type ComponentType = string | any

export interface StepItem {
  /** @deprecated Please use `content` instead. */
  description?: VueNode
  content?: VueNode
  disabled?: boolean
  icon?: VueNode
  status?: Status
  subTitle?: VueNode
  title?: VueNode
  classNames?: Partial<Record<ItemSemanticName, string>>
  styles?: Partial<Record<ItemSemanticName, CSSProperties>>
  onClick?: (e: MouseEvent) => void
  class?: string
  style?: CSSProperties
}

export type StepIconRender = (info: {
  index: number
  status: Status
  title: VueNode
  // @deprecated Please use `content` instead.
  description: VueNode
  content: VueNode
  node: VueNode
}) => VueNode

export interface RenderInfo {
  index: number
  active: boolean
  item: StepItem
}

export interface StepsProps {
  // style
  prefixCls?: string
  style?: CSSProperties
  className?: string
  classNames?: Partial<Record<SemanticName, string>>
  styles?: Partial<Record<SemanticName, CSSProperties>>
  rootClassName?: string

  // layout
  orientation?: 'horizontal' | 'vertical'
  titlePlacement?: 'horizontal' | 'vertical'

  // a11y
  /** Internal usage of antd. Do not deps on this. */
  components?: {
    root?: ComponentType
    item?: ComponentType
  }

  // data
  status?: Status
  current?: number
  initial?: number
  items?: StepItem[]
  onChange?: (current: number) => void

  // render
  iconRender?: (
    originNode: any,
    info: RenderInfo & {
      components: {
        Icon: any
      }
    },
  ) => any
  itemRender?: (originNode: any, info: RenderInfo) => any
  itemWrapperRender?: (originNode: any) => any
}

export interface StepProps {
  // style
  prefixCls?: string
  classNames: StepsProps['classNames']
  styles: StepsProps['styles']

  // data
  data: StepItem
  nextStatus?: Status
  active?: boolean
  index: number
  last: boolean

  // render
  iconRender?: StepsProps['iconRender']
  icon?: VueNode
  itemRender?: StepsProps['itemRender']
  itemWrapperRender?: StepsProps['itemWrapperRender']

  // Event
  onClick?: (index: number) => void
}

export interface StepWrapperProps {
  itemCls: string
  data: StepItem
  classNames?: StepsProps['classNames']
  styles?: StepsProps['styles']
  nextStatus?: Status
  last: boolean
  iconRender?: StepsProps['iconRender']
  renderInfo: RenderInfo
}

/**
 * `itemRender` gets the component as a node and may add props to it, so none of these
 * can have the name of an attribute or a listener.
 */
export interface StepItemProps {
  itemComponent?: ComponentType
  itemAttrs: Record<string, any>
  wrapperProps: StepWrapperProps
  itemWrapperRender?: StepsProps['itemWrapperRender']
}

export interface StepIconSemanticContextProps {
  className?: string
  style?: CSSProperties
}

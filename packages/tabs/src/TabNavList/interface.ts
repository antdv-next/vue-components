import type { Tab } from '../interface'

export interface TabWrapperInfo {
  /** The default node of the tab, made anew each time it is read. */
  node: any
  tab: Tab
  index: number
}

export type RenderTabWrapper = (info: TabWrapperInfo) => any

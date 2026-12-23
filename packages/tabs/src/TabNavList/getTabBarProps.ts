import type { TabNavListWrapperProps } from '../interface'

/** What `renderTabBar` gets. Vapor uses `getTabBarProps.vapor.ts` in its place. */
export default function getTabBarProps(props: TabNavListWrapperProps): Record<string, any> {
  const { renderTabBar, ...restProps } = props
  return restProps
}

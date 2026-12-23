import type { TabNavListWrapperProps } from '../interface'

/**
 * Not a copy: reading every prop here would run `renderTabBar` again whenever one changes,
 * which makes a new tab bar each time. Instead, the default one follows what it is given.
 */
export default function getTabBarProps(props: TabNavListWrapperProps): Record<string, any> {
  return props
}

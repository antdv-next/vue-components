import type { MenuProps } from '../../src'

const items: MenuProps['items'] = [
  { key: 'mail', label: 'Mail', extra: '3' },
  {
    key: 'files',
    label: 'Files',
    children: [
      { key: 'recent', label: 'Recent' },
      {
        key: 'shared',
        label: 'Shared',
        children: [
          { key: 'with-me', label: 'With me' },
          { key: 'by-me', label: 'By me' },
        ],
      },
    ],
  },
  { type: 'divider' },
  {
    type: 'group',
    label: 'Settings',
    children: [
      { key: 'account', label: 'Account' },
      { key: 'billing', label: 'Billing', disabled: true },
    ],
  },
  { key: 'help', label: 'Help' },
]

export default items

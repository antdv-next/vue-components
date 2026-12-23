export interface Address {
  value: string
  label: string
  disabled?: boolean
  children?: Address[]
}

export function getOptions(): Address[] {
  return [
    {
      value: 'fj',
      label: 'Fujian',
      children: [
        { value: 'xiamen', label: 'Xiamen' },
        { value: 'fuzhou', label: 'Fuzhou', disabled: true, children: [{ value: 'mawei', label: 'Mawei' }] },
      ],
    },
    {
      value: 'zj',
      label: 'Zhejiang',
      children: [
        {
          value: 'hangzhou',
          label: 'Hangzhou',
          children: [{ value: 'yuhang', label: 'Yuhang' }, { value: 'xihu', label: 'Xihu' }],
        },
        { value: 'ningbo', label: 'Ningbo' },
      ],
    },
    { value: 'bj', label: 'Beijing', children: [{ value: 'chaoyang', label: 'Chaoyang' }] },
    // More than the column shows, to scroll to the active one
    ...Array.from({ length: 30 }, (_, i) => ({
      value: `city${i}`,
      label: `City ${i}`,
      children: Array.from({ length: 30 }, (_, j) => ({ value: `district${j}`, label: `District ${i}-${j}` })),
    })),
  ]
}

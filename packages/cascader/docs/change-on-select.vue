<script setup lang="ts">
import type { CascaderProps } from '../src'
import Cascader from '../src'
import './assets/index.less'

const options = [
  {
    label: 'Women Clothing',
    value: 'Women Clothing',
    children: [
      {
        label: 'Women Tops, Blouses & Tee',
        value: 'Women Tops, Blouses & Tee',
        children: [
          {
            label: 'Women T-Shirts',
            value: 'Women T-Shirts',
          },
          {
            label: 'Women Tops',
            value: 'Women Tops',
          },
          {
            label: 'Women Tank Tops & Camis',
            value: 'Women Tank Tops & Camis',
          },
          {
            label: 'Women Blouses',
            value: 'Women Blouses',
          },
        ],
      },
      {
        label: 'Women Suits',
        value: 'Women Suits',
        children: [
          {
            label: 'Women Suit Pants',
            value: 'Women Suit Pants',
          },
          {
            label: 'Women Suit Sets',
            value: 'Women Suit Sets',
          },
          {
            label: 'Women Blazers',
            value: 'Women Blazers',
          },
        ],
      },
      {
        label: 'Women Co-ords',
        value: 'Women Co-ords',
        children: [
          {
            label: 'Two-piece Outfits',
            value: 'Two-piece Outfits',
          },
        ],
      },
    ],
  },
]

const onChange: CascaderProps['onChange'] = (value, selectedOptions) => {
  console.log(value, selectedOptions)
}

const loadData: CascaderProps['loadData'] = (selectedOptions) => {
  console.log('loadData', selectedOptions)
}
</script>

<template>
  <Cascader
    show-search
    :options="options"
    change-on-select
    expand-trigger="hover"
    :load-data="loadData"
    @change="onChange"
  />
</template>

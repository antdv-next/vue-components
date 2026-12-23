<script setup lang="ts">
import Pagination from '@v-c/pagination'
import { shallowRef } from 'vue'

const current = shallowRef(1)
const total = shallowRef(200)
const disabled = shallowRef(false)
const showLessItems = shallowRef(false)
</script>

<template>
  <p>
    <button type="button" @click="current = 10">
      page 10
    </button>
    <button type="button" @click="total = total === 200 ? 45 : 200">
      total {{ total }}
    </button>
    <button type="button" @click="disabled = !disabled">
      disabled {{ disabled }}
    </button>
    <button type="button" @click="showLessItems = !showLessItems">
      less {{ showLessItems }}
    </button>
  </p>
  <Pagination
    :current="current"
    :total="total"
    :disabled="disabled"
    :show-less-items="showLessItems"
    :show-total="(all, range) => `${range[0]} - ${range[1]} of ${all}`"
    @change="page => current = page"
  />
</template>

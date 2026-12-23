<script setup lang="ts">
import Pagination from '@v-c/pagination'
import enUS from '@v-c/pagination/locale/en_US'
import { shallowRef } from 'vue'
import { getSizeChangerRender } from './size-changer'

const sizeChangerRender = getSizeChangerRender()
const last = shallowRef('')
const goButton = shallowRef(false)
</script>

<template>
  <p>
    <button type="button" @click="goButton = !goButton">
      go button {{ goButton }}
    </button>
    {{ last }}
  </p>
  <Pagination
    :total="500"
    :default-current="3"
    :locale="enUS"
    :show-quick-jumper="{ goButton }"
    :size-changer-render="sizeChangerRender"
    @change="(page, size) => last = `page ${page}, size ${size}`"
  />
</template>

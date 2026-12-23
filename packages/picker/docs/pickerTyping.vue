<script setup lang="ts">
import dayjs from 'dayjs'
import { ref } from 'vue'
import { Picker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const picker = ref<InstanceType<typeof Picker>>()
const invalid = ref(false)
const log = ref('')
</script>

<template>
  <p>
    <button type="button" class="focus" @click="picker?.focus()">
      focus()
    </button>
    <button type="button" class="blur" @click="picker?.blur()">
      blur()
    </button>
    <label><input v-model="invalid" type="checkbox" class="invalid"> preserveInvalidOnBlur</label>
  </p>
  <Picker
    ref="picker"
    class-name="free"
    :generate-config="generateConfig"
    :locale="enUS"
    :format="['YYYY-MM-DD', 'DD.MM.YYYY']"
    :preserve-invalid-on-blur="invalid"
    :on-change="(_, text) => { log = `${text}` }"
  />
  <Picker
    class-name="mask"
    :generate-config="generateConfig"
    :locale="enUS"
    :default-value="dayjs('2026-09-10')"
    :format="{ format: 'YYYY-MM-DD', type: 'mask' }"
    :on-change="(_, text) => { log = `${text}` }"
  />
  <p class="log">
    {{ log }}
  </p>
</template>

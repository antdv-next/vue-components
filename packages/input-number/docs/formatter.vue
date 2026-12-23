<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

function getSum(str: string) {
  let total = 0
  str.split('').forEach((c) => {
    const num = Number(c)
    if (!Number.isNaN(num)) {
      total += num
    }
  })
  return total
}

const CHINESE_NUMBERS = '零一二三四五六七八九'

function chineseParser(text: string | undefined) {
  const parsed = [...text!]
    .map((cell) => {
      const index = CHINESE_NUMBERS.indexOf(cell)
      if (index !== -1) {
        return index
      }
      return cell
    })
    .join('')

  if (Number.isNaN(Number(parsed))) {
    return text!
  }
  return parsed
}

function chineseFormatter(value: any) {
  return [...String(value)]
    .map((cell) => {
      const index = Number(cell)
      if (!Number.isNaN(index)) {
        return CHINESE_NUMBERS[index]
      }
      return cell
    })
    .join('')
}

const value = ref<number | string>(1000)

const addCommas = (text: string) => text.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

function userTypingFormatter(val: any, { userTyping, input }: { userTyping: boolean, input: string }) {
  if (userTyping) {
    return input
  }
  return addCommas(`$ ${val}`)
}

function onControlledChange(val: any) {
  value.value = val
}

function onChineseChange(val: any) {
  console.log(val)
  value.value = val
}

const strangeParser = (val: string | undefined) => (val!.match(/^\$ ([\d.]*) .*$/) || [])[1]!
</script>

<template>
  <div style="margin: 10px">
    <InputNumber
      aria-label="Controlled number input demonstrating a custom currency format"
      :default-value="1000"
      :formatter="val => addCommas(`$ ${val}`)"
      @change="console.log"
    />
    <InputNumber
      aria-label="Controlled number input demonstrating a custom percentage format"
      :default-value="100"
      :formatter="val => `${val}%`"
      :parser="val => val!.replace('%', '')"
      @change="console.log"
    />
    <InputNumber
      aria-label="Controlled number input demonstrating a custom format to add commas"
      style="width: 100px"
      :formatter="val => addCommas(`${val}`)"
      @change="console.log"
    />

    <div>
      <h1>In Control</h1>
      <InputNumber
        aria-label="Controlled number input demonstrating a custom format"
        :value="value"
        :formatter="userTypingFormatter"
        @change="onControlledChange"
      />

      <InputNumber
        aria-label="Controlled number input demonstrating a custom format"
        :value="value"
        :parser="chineseParser"
        :formatter="chineseFormatter"
        @change="onChineseChange"
      />
    </div>

    <div>
      <h1>Strange Format</h1>
      <InputNumber
        aria-label="Number input example demonstrating a strange custom format"
        :default-value="1000"
        :formatter="val => `$ ${val} - ${getSum(String(val))}`"
        :parser="strangeParser"
        @change="console.log"
      />
    </div>
  </div>
</template>

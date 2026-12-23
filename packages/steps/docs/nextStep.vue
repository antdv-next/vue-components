<script setup lang="ts">
import { ref } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'
import './nextStep.css'

function generateRandomSteps() {
  const n = Math.floor(Math.random() * 3) + 3
  const arr: Array<{ title: string }> = []
  for (let i = 0; i < n; i++) {
    arr.push({
      title: `步骤${i + 1}`,
    })
  }
  return arr
}

const steps = generateRandomSteps()

const currentStep = ref(Math.floor(Math.random() * steps.length))

function nextStep() {
  let s = currentStep.value + 1
  if (s === steps.length) {
    s = 0
  }
  currentStep.value = s
}

const iconRender = createIconRender()
</script>

<template>
  <form class="my-step-form">
    <div>这个demo随机生成3~6个步骤，初始随机进行到其中一个步骤</div>
    <div>当前正在执行第{{ currentStep + 1 }}步</div>
    <div class="my-step-container">
      <Steps
        :current="currentStep"
        :icon-render="iconRender"
        :items="steps.map(s => ({ title: s.title }))"
      />
    </div>

    <div>
      <button type="button" @click="nextStep">
        下一步
      </button>
    </div>
  </form>
</template>

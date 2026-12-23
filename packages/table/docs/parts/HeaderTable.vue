<template>
  <div :style="{ background: '#fff' }">
    header table
  </div>
  <table v-bind="$attrs">
    <slot />
  </table>
</template>

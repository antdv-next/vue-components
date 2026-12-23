<script setup lang="ts">
import AllowClear from './allow-clear.vue'
import Clear from './clear.vue'
import CombinationKeyFormat from './combination-key-format.vue'
import Content from './content.vue'
import Controlled from './controlled.vue'
import Custom from './custom.vue'
import Debug from './debug.vue'
import Decimal from './decimal.vue'
import DynamicMinMax from './dynamic-min-max.vue'
import DynamicPlaceholder from './dynamic-placeholder.vue'
import Focus from './focus.vue'
import Format from './format.vue'
import Formatter from './formatter.vue'
import InputControl from './input-control.vue'
import Methods from './methods.vue'
import OnStep from './on-step.vue'
import Precision from './precision.vue'
import PrefixSuffix from './prefix-suffix.vue'
import Range from './range.vue'
import Simple from './simple.vue'
import SmallStep from './small-step.vue'
import SpinnerSwitches from './spinner-switches.vue'
import Spinner from './spinner.vue'
import Wheel from './wheel.vue'

import './assets/index.less'
</script>

<template>
  <Story title="InputNumber">
    <Variant title="simple">
      <Simple />
    </Variant>
    <Variant title="combination-key-format">
      <CombinationKeyFormat />
    </Variant>
    <Variant title="custom">
      <Custom />
    </Variant>
    <Variant title="debug">
      <Debug />
    </Variant>
    <Variant title="decimal">
      <Decimal />
    </Variant>
    <Variant title="formatter">
      <Formatter />
    </Variant>
    <Variant title="input-control">
      <InputControl />
    </Variant>
    <Variant title="precision">
      <Precision />
    </Variant>
    <Variant title="small-step">
      <SmallStep />
    </Variant>
    <Variant title="on-step">
      <OnStep />
    </Variant>
    <Variant title="wheel">
      <Wheel />
    </Variant>
    <Variant title="focus">
      <Focus />
    </Variant>
    <Variant title="prefix-suffix">
      <PrefixSuffix />
    </Variant>
    <Variant title="allow-clear">
      <AllowClear />
    </Variant>
    <Variant title="spinner">
      <Spinner />
    </Variant>
    <Variant title="dynamic-min-max">
      <DynamicMinMax />
    </Variant>
    <Variant title="dynamic-placeholder">
      <DynamicPlaceholder />
    </Variant>
    <Variant title="Controlled">
      <Controlled />
    </Variant>
    <Variant title="Range and precision">
      <Range />
    </Variant>
    <Variant title="Format">
      <Format />
    </Variant>
    <Variant title="spinner switches">
      <SpinnerSwitches />
    </Variant>
    <Variant title="Clear">
      <Clear />
    </Variant>
    <Variant title="Content">
      <Content />
    </Variant>
    <Variant title="Methods and events">
      <Methods />
    </Variant>
  </Story>
</template>

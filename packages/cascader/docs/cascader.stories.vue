<script setup lang="ts">
import AdjustOverflow from './adjust-overflow.vue'
import Animation from './animation.vue'
import ChangeOnSelect from './change-on-select.vue'
import CheckStrategies from './check-strategies.vue'
import CustomArrowIcon from './custom-arrow-icon.vue'
import CustomFieldName from './custom-field-name.vue'
import CustomRender from './custom-render.vue'
import CustomTrigger from './custom-trigger.vue'
import Debug from './debug.vue'
import DefaultExpandSingleOption from './default-expand-single-option.vue'
import DefaultValue from './defaultValue.vue'
import Disabled from './disabled.vue'
import DynamicOptions from './dynamic-options.vue'
import Hover from './hover.vue'
import LoadData from './load-data.vue'
import MultipleSearch from './multiple-search.vue'
import Multiple from './multiple.vue'
import OptionRender from './option-render.vue'
import PanelOptions from './panel-options.vue'
import Panel from './panel.vue'
import PopupRender from './popup-render.vue'
import RcForm from './rc-form.vue'
import SearchRender from './search-render.vue'
import Search from './search.vue'
import Simple from './simple.vue'
import TextTrigger from './text-trigger.vue'
import ToggleProps from './toggle-props.vue'
import Value from './value.vue'
import Visible from './visible.vue'
</script>

<template>
  <Story title="Cascader">
    <Variant title="simple">
      <Simple />
    </Variant>
    <Variant title="adjust-overflow">
      <AdjustOverflow />
    </Variant>
    <Variant title="animation">
      <Animation />
    </Variant>
    <Variant title="change-on-select">
      <ChangeOnSelect />
    </Variant>
    <Variant title="custom-arrow-icon">
      <CustomArrowIcon />
    </Variant>
    <Variant title="custom-field-name">
      <CustomFieldName />
    </Variant>
    <Variant title="debug">
      <Debug />
    </Variant>
    <Variant title="default-expand-single-option">
      <DefaultExpandSingleOption />
    </Variant>
    <Variant title="defaultValue">
      <DefaultValue />
    </Variant>
    <Variant title="disabled">
      <Disabled />
    </Variant>
    <Variant title="dynamic-options">
      <DynamicOptions />
    </Variant>
    <Variant title="hover">
      <Hover />
    </Variant>
    <Variant title="multiple">
      <Multiple />
    </Variant>
    <Variant title="multiple-search">
      <MultipleSearch />
    </Variant>
    <Variant title="option-render">
      <OptionRender />
    </Variant>
    <Variant title="panel">
      <Panel />
    </Variant>
    <Variant title="popup-render">
      <PopupRender />
    </Variant>
    <Variant title="rc-form">
      <RcForm />
    </Variant>
    <Variant title="search">
      <Search />
    </Variant>
    <Variant title="text-trigger">
      <TextTrigger />
    </Variant>
    <Variant title="value">
      <Value />
    </Variant>
    <Variant title="visible">
      <Visible />
    </Variant>
    <Variant title="Basic">
      <ToggleProps />
    </Variant>
    <Variant title="Check strategies">
      <CheckStrategies />
    </Variant>
    <Variant title="Search with custom results">
      <SearchRender />
    </Variant>
    <Variant title="Options loaded later">
      <LoadData />
    </Variant>
    <Variant title="Custom render functions and field names">
      <CustomRender />
    </Variant>
    <Variant title="A trigger of its own">
      <CustomTrigger />
    </Variant>
    <Variant title="Panel with options that change">
      <PanelOptions />
    </Variant>
  </Story>
</template>

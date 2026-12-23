<script setup lang="ts">
import Basic from './basic.vue'
import ComboboxTextarea from './combobox-textarea.vue'
import Combobox from './combobox.vue'
import Controlled from './controlled.vue'
import CustomIcon from './custom-icon.vue'
import CustomLabel from './custom-label.vue'
import CustomList from './custom-list.vue'
import CustomRender from './custom-render.vue'
import CustomTags from './custom-tags.vue'
import DropdownRender from './dropdownRender.vue'
import Email from './email.vue'
import FilterSort from './filterSort.vue'
import Focus from './focus.vue'
import Groups from './groups.vue'
import Loading from './loading.vue'
import MultipleAndTags from './multiple-and-tags.vue'
import MultipleReadonly from './multiple-readonly.vue'
import MaxCount from './multiple-with-maxCount.vue'
import Multiple from './multiple.vue'
import OptGroup from './optgroup.vue'
import OptionRender from './option-render.vue'
import ScrollLoading from './scroll-loading.vue'
import Search from './search.vue'
import Single from './single.vue'
import FieldNames from './singleFieldNames.vue'
import Suggest from './suggest.vue'
import Tags from './tags.vue'
</script>

<template>
  <Story title="Select">
    <Variant title="Single">
      <Single />
    </Variant>
    <Variant title="Multiple">
      <Multiple />
    </Variant>
    <Variant title="Tags">
      <Tags />
    </Variant>
    <Variant title="Combobox">
      <Combobox />
    </Variant>
    <Variant title="OptGroup">
      <OptGroup />
    </Variant>
    <Variant title="Controlled">
      <Controlled />
    </Variant>
    <Variant title="Loading">
      <Loading />
    </Variant>
    <Variant title="Focus">
      <Focus />
    </Variant>
    <Variant title="FilterSort">
      <FilterSort />
    </Variant>
    <Variant title="CustomIcon">
      <CustomIcon />
    </Variant>
    <Variant title="DropdownRender">
      <DropdownRender />
    </Variant>
    <Variant title="OptionRender">
      <OptionRender />
    </Variant>
    <Variant title="MaxCount">
      <MaxCount />
    </Variant>
    <Variant title="Email">
      <Email />
    </Variant>
    <Variant title="Suggest">
      <Suggest />
    </Variant>
    <Variant title="ScrollLoading">
      <ScrollLoading />
    </Variant>
    <Variant title="CustomLabel">
      <CustomLabel />
    </Variant>
    <Variant title="CustomTags">
      <CustomTags />
    </Variant>
    <Variant title="MultipleReadonly">
      <MultipleReadonly />
    </Variant>
    <Variant title="FieldNames">
      <FieldNames />
    </Variant>
    <Variant title="Basic">
      <Basic />
    </Variant>
    <Variant title="Search in 1000 options">
      <Search />
    </Variant>
    <Variant title="Multiple and tags">
      <MultipleAndTags />
    </Variant>
    <Variant title="Groups, field names and direction">
      <Groups />
    </Variant>
    <Variant title="Custom render functions">
      <CustomRender />
    </Variant>
    <Variant title="Combobox with a textarea">
      <ComboboxTextarea />
    </Variant>
    <Variant title="BaseSelect with a list of its own">
      <CustomList />
    </Variant>
  </Story>
</template>

<script setup lang="ts">
import Animation from './animation.vue'
import Aria from './aria.vue'
import Caption from './caption.vue'
import ChildrenIndent from './childrenIndent.vue'
import ClassName from './className.vue'
import ClickSummaryRow from './click-summary-row.vue'
import ColspanRowspanLegacy from './colspan-rowspan-legacy.vue'
import ColspanRowspan from './colspan-rowspan.vue'
import ColumnHidden from './column-hidden.vue'
import ColumnResize from './column-resize.vue'
import ComponentsInCells from './components-in-cells.vue'
import Components from './components.vue'
import Dropdown from './dropdown.vue'
import EllipsisCustomTooltip from './ellipsis-custom-tooltip.vue'
import Ellipsis from './ellipsis.vue'
import ExpandableAndTree from './expandable-and-tree.vue'
import ExpandedRowClassName from './expandedRowClassName.vue'
import ExpandedRowRender from './expandedRowRender.vue'
import ExpandedSticky from './expandedSticky.vue'
import ExpandIcon from './expandIcon.vue'
import FixedHeaderAndSummary from './fixed-header-and-summary.vue'
import FixedColumnsAutoHeight from './fixedColumns-auto-height.vue'
import FixedColumnsResize from './fixedColumns-resize.vue'
import FixedColumns from './fixedColumns.vue'
import FixedColumnsAndHeader from './fixedColumnsAndHeader.vue'
import FixedColumnsAndHeaderRtl from './fixedColumnsAndHeaderRtl.vue'
import GroupingColumnsHidden from './grouping-columns-hidden.vue'
import GroupingColumns from './grouping-columns.vue'
import HeaderBodyCell from './header-body-cell.vue'
import HideHeader from './hide-header.vue'
import HoverPerf from './hover-perf.vue'
import JsxColumns from './jsx-columns.vue'
import Jsx from './jsx.vue'
import Key from './key.vue'
import MeasureRowRender from './measureRowRender.vue'
import Nested from './nested.vue'
import NoData from './no-data.vue'
import ReactDnd from './react-dnd.vue'
import ReactiveData from './reactive-data.vue'
import ResizableColumn from './resizable-column.vue'
import RowHoverable from './row-hoverable.vue'
import RowAndCellClick from './rowAndCellClick.vue'
import ScopeCol from './scopeCol.vue'
import ScopeRow from './scopeRow.vue'
import ScrollX from './scrollX.vue'
import ScrollXY from './scrollXY.vue'
import ScrollY from './scrollY.vue'
import Shadow from './shadow.vue'
import Simple from './simple.vue'
import StickyHeader from './stickyHeader.vue'
import StickyHeaderAndSummary from './stickyHeaderAndSummary.vue'
import StyledComponents from './styled-components.vue'
import SubTable from './subTable.vue'
import TitleAndFooter from './title-and-footer.vue'
import VirtualColumns from './virtual-columns.vue'
import VirtualExpandable from './virtual-expandable.vue'
import VirtualListGrid from './virtual-list-grid.vue'
import VirtualList from './virtual-list.vue'
import Virtual from './virtual.vue'
import './assets/index.less'
</script>

<template>
  <Story title="Table">
    <Variant title="simple">
      <Simple />
    </Variant>
    <Variant title="scroll-x">
      <ScrollX />
    </Variant>
    <Variant title="scroll-y">
      <ScrollY />
    </Variant>
    <Variant title="scroll-xy">
      <ScrollXY />
    </Variant>
    <Variant title="fixed-columns">
      <FixedColumns />
    </Variant>
    <Variant title="fixed-columns-auto-height">
      <FixedColumnsAutoHeight />
    </Variant>
    <Variant title="fixed-columns-resize">
      <FixedColumnsResize />
    </Variant>
    <Variant title="fixed-columns-and-header">
      <FixedColumnsAndHeader />
    </Variant>
    <Variant title="fixed-columns-and-header-rtl">
      <FixedColumnsAndHeaderRtl />
    </Variant>
    <Variant title="grouping-columns">
      <GroupingColumns />
    </Variant>
    <Variant title="grouping-columns-hidden">
      <GroupingColumnsHidden />
    </Variant>
    <Variant title="header-body-cell">
      <HeaderBodyCell />
    </Variant>
    <Variant title="column-hidden">
      <ColumnHidden />
    </Variant>
    <Variant title="column-resize">
      <ColumnResize />
    </Variant>
    <Variant title="resizable-column">
      <ResizableColumn />
    </Variant>
    <Variant title="colspan-rowspan">
      <ColspanRowspan />
    </Variant>
    <Variant title="colspan-rowspan-legacy">
      <ColspanRowspanLegacy />
    </Variant>
    <Variant title="components">
      <Components />
    </Variant>
    <Variant title="dropdown">
      <Dropdown />
    </Variant>
    <Variant title="ellipsis">
      <Ellipsis />
    </Variant>
    <Variant title="ellipsis-custom-tooltip">
      <EllipsisCustomTooltip />
    </Variant>
    <Variant title="children-indent">
      <ChildrenIndent />
    </Variant>
    <Variant title="expand-icon">
      <ExpandIcon />
    </Variant>
    <Variant title="expanded-row-classname">
      <ExpandedRowClassName />
    </Variant>
    <Variant title="expanded-row-render">
      <ExpandedRowRender />
    </Variant>
    <Variant title="expanded-sticky">
      <ExpandedSticky />
    </Variant>
    <Variant title="hide-header">
      <HideHeader />
    </Variant>
    <Variant title="row-hoverable">
      <RowHoverable />
    </Variant>
    <Variant title="row-and-cell-click">
      <RowAndCellClick />
    </Variant>
    <Variant title="key">
      <Key />
    </Variant>
    <Variant title="nested">
      <Nested />
    </Variant>
    <Variant title="no-data">
      <NoData />
    </Variant>
    <Variant title="aria">
      <Aria />
    </Variant>
    <Variant title="caption">
      <Caption />
    </Variant>
    <Variant title="class-name">
      <ClassName />
    </Variant>
    <Variant title="click-summary-row">
      <ClickSummaryRow />
    </Variant>
    <Variant title="hover-perf">
      <HoverPerf />
    </Variant>
    <Variant title="jsx" vdom-only="用 <Column>、<ColumnGroup> 子元素写列">
      <Jsx />
      <template #vapor>
        <JsxColumns />
      </template>
    </Variant>
    <Variant title="measure-row-render">
      <MeasureRowRender />
    </Variant>
    <Variant title="scope-col">
      <ScopeCol />
    </Variant>
    <Variant title="scope-row">
      <ScopeRow />
    </Variant>
    <Variant title="shadow">
      <Shadow />
    </Variant>
    <Variant title="sticky-header">
      <StickyHeader />
    </Variant>
    <Variant title="sticky-header-and-summary">
      <StickyHeaderAndSummary />
    </Variant>
    <Variant title="sub-table">
      <SubTable />
    </Variant>
    <Variant title="title-and-footer">
      <TitleAndFooter />
    </Variant>
    <Variant title="animation">
      <Animation />
    </Variant>
    <Variant title="virtual">
      <Virtual />
    </Variant>
    <Variant title="virtual-columns">
      <VirtualColumns />
    </Variant>
    <Variant title="virtual-list">
      <VirtualList />
    </Variant>
    <Variant title="react-dnd">
      <ReactDnd />
    </Variant>
    <Variant title="styled-components">
      <StyledComponents />
    </Variant>
    <Variant title="virtual-list-grid">
      <VirtualListGrid />
    </Variant>
    <Variant title="Reactive data">
      <ReactiveData />
    </Variant>
    <Variant title="Components in cells, merged cells, nested headers">
      <ComponentsInCells />
    </Variant>
    <Variant title="Expandable rows and tree data">
      <ExpandableAndTree />
    </Variant>
    <Variant title="Fixed header, columns and summary">
      <FixedHeaderAndSummary />
    </Variant>
    <Variant title="Virtual table with expandable rows">
      <VirtualExpandable />
    </Variant>
  </Story>
</template>

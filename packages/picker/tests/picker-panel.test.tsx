import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, nextTick, reactive } from 'vue'
import { PickerPanel } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const isVapor = !!(PickerPanel as any).__vapor

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const $$ = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector))
const texts = (selector: string) => $$(selector).map(el => el.textContent)

function mountPanel(initial: Record<string, any> = {}) {
  const props = reactive<Record<string, any>>({
    generateConfig,
    locale: enUS,
    defaultPickerValue: dayjs('2026-09-03'),
    ...initial,
  })
  const wrapper = mount(() => <PickerPanel {...props} />, { attachTo: document.body })
  return { wrapper, props }
}

const fire = (el: Element, type: string) => el.dispatchEvent(new MouseEvent(type))

describe('picker panel', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['date', 42, '30', '2026-08-30', ['Sep', '2026']],
    ['week', 48, '36', null, ['Sep', '2026']],
    ['month', 12, 'Jan', '2026-01', ['2026']],
    ['quarter', 4, 'Q1', '2026-Q1', ['2026']],
    ['year', 12, '2019', '2019', ['2020-2029']],
    ['decade', 12, '1990-1999', null, []],
  ])('shows the cells and the header of %s', (mode, count, text, title, header) => {
    mountPanel({ mode })
    expect($('.vc-picker-panel').firstElementChild!.className).toBe(`vc-picker-${mode}-panel`)
    expect($$('td')).toHaveLength(count)
    expect($('td').textContent).toBe(text)
    expect($('td').getAttribute('title')).toBe(title)
    expect(texts('.vc-picker-header-view button')).toEqual(header)
    expect($('.vc-picker-header-view').textContent).toBe(header.join('') || '2000-2099')
  })

  it('goes down from the decades to a day, and up again', async () => {
    const onPanelChange = vi.fn()
    const onChange = vi.fn()
    mountPanel({ onPanelChange, onChange })
    const panel = () => $('.vc-picker-panel').firstElementChild!.className
    const click = async (selector: string, text?: string) => {
      $$(selector).find(el => !text || el.textContent === text)!.click()
      await nextTick()
    }

    await click('.vc-picker-year-btn')
    expect(panel()).toBe('vc-picker-year-panel')
    await click('.vc-picker-decade-btn')
    expect(panel()).toBe('vc-picker-decade-panel')
    await click('td', '2030-2039')
    expect(panel()).toBe('vc-picker-year-panel')
    await click('td', '2031')
    expect(panel()).toBe('vc-picker-month-panel')
    await click('td', 'Feb')
    expect(panel()).toBe('vc-picker-date-panel')
    expect(onChange).not.toHaveBeenCalled()
    await click('td[title="2031-02-05"]')
    expect(onChange.mock.calls.map(([date]) => date.format('YYYY-MM-DD'))).toEqual(['2031-02-05'])
    expect(texts('.vc-picker-cell-selected')).toEqual(['5'])

    await click('.vc-picker-month-btn')
    expect(panel()).toBe('vc-picker-month-panel')
    expect(onPanelChange.mock.calls.map(([, mode]) => mode)).toEqual(['year', 'decade', 'year', 'month', 'date', 'month'])
  })

  it('moves with the buttons of the header, as far as the limits let it', async () => {
    const onPickerValueChange = vi.fn()
    mountPanel({ onPickerValueChange, minDate: dayjs('2026-08-15'), maxDate: dayjs('2027-08-20') })
    const button = (name: string) => $(`.vc-picker-header-${name}-btn`) as HTMLButtonElement
    const disabled = () => ['super-prev', 'prev', 'next', 'super-next'].filter((name) => {
      expect(button(name).classList.contains(`vc-picker-header-${name}-btn-disabled`)).toBe(button(name).disabled)
      return button(name).disabled
    })
    expect(disabled()).toEqual(['super-prev', 'super-next'])

    button('prev').click()
    await nextTick()
    expect(disabled()).toEqual(['super-prev', 'prev'])
    button('super-next').click()
    await nextTick()
    expect(disabled()).toEqual(['next', 'super-next'])
    expect(onPickerValueChange.mock.calls.map(([date]) => date.format('YYYY-MM'))).toEqual(['2026-08', '2027-08'])
    expect(texts('.vc-picker-header-view button')).toEqual(['Aug', '2027'])
  })

  it('takes the icons, the order and the classes of the header', async () => {
    const { props } = mountPanel({
      prevIcon: null,
      nextIcon: 'next',
      superPrevIcon: () => <i>first</i>,
      locale: { ...enUS, monthBeforeYear: true, monthFormat: 'MMMM' },
      classNames: { header: 'my-header' },
      styles: { header: { color: 'red' } },
    })
    expect($('.vc-picker-header').classList.contains('my-header')).toBe(true)
    expect($('.vc-picker-header').style.color).toBe('red')
    expect(texts('.vc-picker-header button')).toEqual(['first', '', 'September', '2026', 'next', '\u00BB'])
    expect($('.vc-picker-header i')).toBeTruthy()

    props.nextIcon = undefined
    props.locale = { ...enUS, monthBeforeYear: false }
    await nextTick()
    expect(texts('.vc-picker-header button')).toEqual(['first', '', '2026', 'Sep', '\u203A', '\u00BB'])

    props.hideHeader = true
    await nextTick()
    expect($('.vc-picker-header')).toBeNull()
  })

  it('leaves out disabled cells', async () => {
    const onSelect = vi.fn()
    const onHover = vi.fn()
    const types = new Set<string>()
    mountPanel({
      onSelect,
      onHover,
      showWeek: true,
      disabledDate: (date: any, { type }: any) => {
        types.add(type)
        return date.date() === (type === 'week' ? 6 : 10)
      },
    })
    expect([...types].sort()).toEqual(['date', 'week'])
    expect(texts('.vc-picker-cell-disabled')).toEqual(['37', '10', '10'])

    for (const el of $$('.vc-picker-cell-disabled')) {
      el.click()
      fire(el, 'mouseenter')
      fire(el, 'mouseleave')
    }
    expect(onSelect).not.toHaveBeenCalled()
    expect(onHover).not.toHaveBeenCalled()

    fire($('td[title="2026-09-11"]'), 'mouseenter')
    fire($('td[title="2026-09-11"]'), 'mouseleave')
    expect(onHover.mock.calls.map(([date]) => date?.format('YYYY-MM-DD'))).toEqual(['2026-09-11', undefined])
    // The number of the week stands for its first day
    $$('.vc-picker-cell-week')[2]!.click()
    expect(onSelect.mock.calls[0]![0].format('YYYY-MM-DD')).toBe('2026-09-13')
  })

  it('shows the selected and the hovered dates', async () => {
    const { props } = mountPanel({ multiple: true, value: [dayjs('2026-09-10'), dayjs('2026-09-12')] })
    const titles = (name: string) => $$(`.vc-picker-cell-${name}`).map(el => el.title)
    expect(titles('selected')).toEqual(['2026-09-10', '2026-09-12'])

    props.hoverValue = [dayjs('2026-09-20')]
    await nextTick()
    expect(titles('hover')).toEqual(['2026-09-20'])

    props.hoverRangeValue = [dayjs('2026-09-16'), dayjs('2026-09-13')]
    await nextTick()
    expect(titles('selected')).toEqual([])
    expect(titles('range-start')).toEqual(['2026-09-13'])
    expect(titles('in-range')).toEqual(['2026-09-14', '2026-09-15'])
    expect(titles('range-end')).toEqual(['2026-09-16'])

    props.mode = 'week'
    props.hoverRangeValue = [dayjs('2026-09-06'), dayjs('2026-09-20')]
    await nextTick()
    expect($$('tr[class]').map(el => el.className.replaceAll('vc-picker-week-panel-row', 'row'))).toEqual([
      'row',
      'row row-range-start',
      'row row-range-hover',
      'row row-range-end row-hover',
      'row',
      'row',
    ])
    expect($$('.vc-picker-cell-in-range')).toHaveLength(0)

    props.mode = 'month'
    props.hoverRangeValue = [dayjs('2026-02-01'), dayjs('2026-04-01')]
    await nextTick()
    expect([...titles('range-start'), ...titles('in-range'), ...titles('range-end')]).toEqual(['2026-02', '2026-03', '2026-04'])
  })

  it('renders cells with cellRender, and keeps them when others change', async () => {
    const cellRender = vi.fn((date: any, info: any) => <b class={info.type}>{date.date()}</b>)
    const { props } = mountPanel({ cellRender })
    expect($('td[title="2026-09-10"]').innerHTML).toContain('<b class="date">10</b>')
    const [date, info] = cellRender.mock.calls[0]!
    expect(date.format('YYYY-MM-DD')).toBe('2026-08-30')
    expect(info.prefixCls).toBe('vc-picker')
    expect(info.today.isSame(dayjs(), 'day')).toBe(true)
    expect(info.locale.locale).toBe('en_US')

    const cell = $('td[title="2026-09-10"] b')
    props.value = dayjs('2026-09-10')
    await nextTick()
    expect($('.vc-picker-cell-selected b')).toBe(cell)

    // The number of a week is not a cell to customize
    props.showWeek = true
    await nextTick()
    expect($('.vc-picker-cell-week').innerHTML).toContain('<div class="vc-picker-cell-inner">36</div>')

    props.cellRender = undefined
    await nextTick()
    expect($('td b')).toBeNull()
    expect(texts('.vc-picker-cell-selected .vc-picker-cell-inner')).toEqual(['10'])
  })

  it('gives cellRender the default node', () => {
    mountPanel({ cellRender: (_: any, info: any) => info.originNode })
    expect($('td[title="2026-09-10"]').innerHTML).toContain('<div class="vc-picker-cell-inner">10</div>')
  })

  it('creates the content of a cell again for another key', async () => {
    const { props } = mountPanel({ cellRender: () => <b key="a" /> })
    const before = $('td b')
    props.cellRender = () => <b key="b" />
    await nextTick()
    expect($$('td b')).toHaveLength(42)
    expect($('td b')).not.toBe(before)
  })

  // The default node of Vapor is an element, there is nothing to clone
  it.skipIf(isVapor)('gives cellRender a default node to clone', () => {
    mountPanel({
      cellRender: (_: any, { originNode }: any) => cloneVNode(originNode, { ...originNode.props, class: [originNode.props.class, 'mine'], title: 't' }),
    })
    expect($('td[title="2026-09-10"] .vc-picker-cell-inner.mine').title).toBe('t')
  })

  it('still supports dateRender and monthCellRender', async () => {
    const { props } = mountPanel({
      dateRender: (date: any, today: any) => `${date.date()}/${dayjs.isDayjs(today)}`,
      monthCellRender: (date: any, locale: any) => `${date.month()}/${locale.locale}`,
    })
    expect($('td[title="2026-09-10"]').textContent).toBe('10/true')
    props.mode = 'month'
    await nextTick()
    expect($('td').textContent).toBe('0/en_US')
    props.mode = 'year'
    await nextTick()
    expect($('td .vc-picker-cell-inner').textContent).toBe('2019')
  })

  it('passes camelCase props to a given panel, which need not declare them', async () => {
    const onSelect = vi.fn()
    const Custom = (props: any) => (
      <section onClick={() => props.onSelect(props.pickerValue)}>
        {`${props.prefixCls} ${props.pickerValue.format('YYYY-MM')} ${!!props.generateConfig}`}
      </section>
    )
    mountPanel({ components: { date: Custom }, onSelect })
    expect($('section').textContent).toBe('vc-picker 2026-09 true')
    $('section').click()
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('selects the time next to the date', async () => {
    const onSelect = vi.fn()
    const { props } = mountPanel({
      onSelect,
      picker: 'date',
      showTime: { use12Hours: true, minuteStep: 30, showMillisecond: true, defaultOpenValue: dayjs('2026-01-01 15:00:00') },
      defaultValue: dayjs('2026-09-03 13:30:05.100'),
    })
    const selected = () => texts('.vc-picker-time-panel-cell-selected')
    const last = () => onSelect.mock.calls.at(-1)![0].format('YYYY-MM-DD HH:mm:ss.SSS')
    expect(selected()).toEqual(['01', '30', '05', '100', 'PM'])
    expect(texts('[data-type="minute"] li')).toEqual(['00', '30'])

    $('td[title="2026-09-10"]').click()
    await nextTick()
    expect(last()).toBe('2026-09-10 13:30:05.100')
    $('[data-type="meridiem"] li').click()
    await nextTick()
    expect(last()).toBe('2026-09-10 01:30:05.100')
    $('[data-type="hour"] [data-value="4"]').click()
    await nextTick()
    expect(last()).toBe('2026-09-10 04:30:05.100')
    expect(selected()).toEqual(['04', '30', '05', '100', 'AM'])
    expect($('.vc-picker-time-panel .vc-picker-header-view').textContent).toBe('04:30:05.100 AM')

    props.showTime = false
    await nextTick()
    expect($('.vc-picker-panel').firstElementChild!.className).toBe('vc-picker-date-panel')
  })

  it('passes attributes to the root, and follows what it is given', async () => {
    const { props } = mountPanel({ 'class': 'mine', 'data-x': '1', 'tabindex': 0, 'direction': 'rtl' })
    const root = $('.vc-picker-panel')
    expect(root.className).toBe('vc-picker-panel vc-picker-panel-rtl mine')
    expect(root.dataset.x).toBe('1')
    expect(root.tabIndex).toBe(0)

    props.pickerValue = dayjs('2030-01-15')
    props.prefixCls = 'rc'
    delete props['data-x']
    await nextTick()
    expect(root.className).toBe('rc-panel rc-panel-rtl mine')
    expect(root.hasAttribute('data-x')).toBe(false)
    expect(texts('.rc-header-view button')).toEqual(['Jan', '2030'])
    expect($('td').title).toBe('2029-12-30')
  })
})

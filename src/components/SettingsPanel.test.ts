import type { Filter } from '@/lottery'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { REGIONS } from '@/regions'
import SettingsPanel from './SettingsPanel.vue'

const allIds = REGIONS.map(r => r.id)

/** v-model の親の代わりに、更新された値を props に戻す */
function mountPanel (modelValue: Filter) {
  const wrapper = mount(SettingsPanel, {
    props: {
      modelValue,
      'onUpdate:modelValue': (value: Filter) => wrapper.setProps({ modelValue: value }),
    },
  })
  return wrapper
}

const value = (wrapper: ReturnType<typeof mountPanel>) => wrapper.props('modelValue') as Filter
const chips = (wrapper: ReturnType<typeof mountPanel>) => wrapper.findAll('.v-chip')
function selectedNames (wrapper: ReturnType<typeof mountPanel>) {
  return chips(wrapper).filter(c => c.classes('v-chip--selected')).map(c => c.text())
}

describe('SettingsPanel', () => {
  it('すべての地域のチップを出し、選択中の地域を示す', () => {
    const wrapper = mountPanel({ regions: new Set(['liyue', 'special']), includeLayers: true })

    expect(chips(wrapper).map(c => c.text())).toEqual(REGIONS.map(r => r.name))
    expect(selectedNames(wrapper)).toEqual(['璃月', '特殊（マップ外）'])
  })

  it('チップで地域を追加・除外する', async () => {
    const wrapper = mountPanel({ regions: new Set(['liyue']), includeLayers: false })

    await chips(wrapper)[0]!.trigger('click')
    expect(value(wrapper)).toEqual({ regions: new Set(['liyue', 'mondstadt']), includeLayers: false })

    await chips(wrapper)[1]!.trigger('click')
    expect(value(wrapper).regions).toEqual(new Set(['mondstadt']))
  })

  it('すべて選択と解除', async () => {
    const wrapper = mountPanel({ regions: new Set(['liyue']), includeLayers: false })

    await wrapper.get('[data-test="select-all"]').trigger('click')
    expect(value(wrapper)).toEqual({ regions: new Set(allIds), includeLayers: false })
    expect(selectedNames(wrapper)).toHaveLength(REGIONS.length)

    await wrapper.get('[data-test="clear"]').trigger('click')
    expect(value(wrapper).regions.size).toBe(0)
    expect(selectedNames(wrapper)).toHaveLength(0)
  })

  it('チップの選択状態をスクリーンリーダーに伝える', async () => {
    const wrapper = mountPanel({ regions: new Set(['mondstadt']), includeLayers: true })

    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('抽選する地域')
    expect(chips(wrapper).every(c => c.attributes('role') === 'checkbox')).toBe(true)
    expect(chips(wrapper).slice(0, 2).map(c => c.attributes('aria-checked'))).toEqual(['true', 'false'])

    await chips(wrapper)[1]!.trigger('click')
    expect(chips(wrapper)[1]!.attributes('aria-checked')).toBe('true')
  })

  it('階層マップのスイッチを切り替える', async () => {
    const wrapper = mountPanel({ regions: new Set(['liyue']), includeLayers: true })
    const input = wrapper.get<HTMLInputElement>('input[type="checkbox"]')
    expect(input.element.checked).toBe(true)

    await input.setValue(false)

    expect(value(wrapper)).toEqual({ regions: new Set(['liyue']), includeLayers: false })
  })
})

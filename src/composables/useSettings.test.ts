import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { REGIONS } from '@/regions'
import { STORAGE_KEY, useSettings } from './useSettings'

const defaults = { regions: new Set(REGIONS.map(r => r.id)), includeLayers: true }

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('useSettings', () => {
  it('保存値が無ければ、全地域を選択して階層を含める', () => {
    expect(useSettings().value).toEqual(defaults)
  })

  it('変更を保存して、次回読み込む', async () => {
    const settings = useSettings()
    settings.value = { regions: new Set(['liyue', 'special']), includeLayers: false }
    await nextTick()

    expect(useSettings().value).toEqual({ regions: new Set(['liyue', 'special']), includeLayers: false })
  })

  it('値の中身を直接書き換えても保存する', async () => {
    const settings = useSettings()
    settings.value.regions.delete('mondstadt')
    await nextTick()

    expect(useSettings().value.regions.has('mondstadt')).toBe(false)
  })

  it('全解除の状態も保存する', async () => {
    const settings = useSettings()
    settings.value = { regions: new Set(), includeLayers: true }
    await nextTick()

    expect(useSettings().value.regions.size).toBe(0)
  })

  it('地域が増える前の保存値は選択を保ち、新しい地域も追加で選べる', async () => {
    localStorage.setItem(STORAGE_KEY, '{"regions":["liyue","sacred-mountain"],"includeLayers":false}')

    const settings = useSettings()
    expect(settings.value).toEqual({ regions: new Set(['liyue', 'sacred-mountain']), includeLayers: false })
    settings.value.regions.add('frostmoon')
    await nextTick()

    expect(useSettings().value.regions).toEqual(new Set(['liyue', 'sacred-mountain', 'frostmoon']))
  })

  it.each([
    'not json',
    'null',
    '{}',
    '{"regions":"liyue","includeLayers":true}',
    '{"regions":["liyue"],"includeLayers":"no"}',
    '{"regions":["liyue","unknown"],"includeLayers":false}',
  ])('壊れた保存値（%s）は既定値にする', saved => {
    localStorage.setItem(STORAGE_KEY, saved)

    expect(useSettings().value).toEqual(defaults)
  })

  it('localStorage が例外を投げても動く', async () => {
    const getItem = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })

    const settings = useSettings()
    expect(settings.value).toEqual(defaults)
    settings.value = { ...settings.value, includeLayers: false }
    await nextTick()

    expect(settings.value.includeLayers).toBe(false)
    expect(getItem).toHaveBeenCalled()
    expect(setItem).toHaveBeenCalled()
  })
})

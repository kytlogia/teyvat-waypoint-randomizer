import { describe, expect, it } from 'vitest'
import { maps } from './data'
import { tileBounds, tileUrl, toLatLng } from './map'

const teyvat = maps[2]!

describe('toLatLng', () => {
  it('origin を足して [y, x] の順にする', () => {
    expect(toLatLng(teyvat, 0, 0)).toEqual([16_411, 24_207])
    expect(toLatLng(teyvat, 373.5, -145.5)).toEqual([16_265.5, 24_580.5])
  })

  it('マップごとの origin を使う', () => {
    expect(toLatLng(maps[7]!, 10, 20)).toEqual([1799, 1859])
  })
})

describe('tileBounds', () => {
  it('totalSize を [高さ, 幅] の範囲にする', () => {
    expect(tileBounds(teyvat)).toEqual([[0, 0], [32_768, 36_864]])
  })
})

describe('tileUrl', () => {
  it('zoom を N の番号にする', () => {
    expect(tileUrl(2, teyvat, 3, 5, -2)).toBe(`https://act-webstatic.hoyoverse.com/map_manage/map/2/${teyvat.version}/3_5_N2.webp`)
  })
})

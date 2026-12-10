import type { Waypoint } from './types.ts'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { allWaypoints } from './data/index.ts'
import { filterWaypoints, pick } from './lottery.ts'

const base = { kind: 'map', labelId: 3, mapId: 2, x: 0, y: 0 } as const
const all: Waypoint[] = [
  { ...base, id: 1, region: 'mondstadt', floorId: null },
  { ...base, id: 2, region: 'liyue', floorId: null },
  { ...base, id: 3, region: 'liyue', floorId: 10 },
  { ...base, id: 4, region: 'enkanomiya', floorId: null },
  { kind: 'special', id: -1, region: 'special', name: '深境螺旋' },
]
const ids = (list: Waypoint[]) => list.map(w => w.id)

describe('filterWaypoints', () => {
  test('選んだ地域だけを残す', () => {
    expect(ids(filterWaypoints(all, { regions: new Set(['liyue', 'enkanomiya']), includeLayers: true }))).toEqual([2, 3, 4])
  })

  test('includeLayers=false は階層の地点だけを除き、別マップと特殊地点は残す', () => {
    const regions = new Set(all.map(w => w.region))

    expect(ids(filterWaypoints(all, { regions, includeLayers: false }))).toEqual([1, 2, 4, -1])
  })

  test('特殊地点だけを選べる', () => {
    expect(ids(filterWaypoints(all, { regions: new Set(['special']), includeLayers: false }))).toEqual([-1])
  })

  test('地域を選ばなければ0件', () => {
    expect(filterWaypoints(all, { regions: new Set(), includeLayers: true })).toEqual([])
  })
})

describe('pick', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  function mockRandom (...values: number[]) {
    return vi.spyOn(crypto, 'getRandomValues').mockImplementation(array => {
      (array as Uint32Array)[0] = values.shift()!
      return array
    })
  }

  test('空なら undefined', () => {
    expect(pick([])).toBeUndefined()
  })

  test('常に範囲内で、全候補が出る', () => {
    const list = [0, 1, 2, 3, 4]
    // 1000回で出ない候補がある確率は 5 * 0.8^1000 で、無視できる
    const results = new Set(Array.from({ length: 1000 }, () => pick(list)))

    expect(results).toEqual(new Set(list))
  })

  // 2^32 % 3 = 1 なので、使えない乱数は 2^32 - 1 の1つだけ
  test('端の乱数は引き直す', () => {
    const spy = mockRandom(2 ** 32 - 1, 1)

    expect(pick(['a', 'b', 'c'])).toBe('b')
    expect(spy).toHaveBeenCalledTimes(2)
  })

  test('端の直前の乱数はそのまま使う', () => {
    const spy = mockRandom(2 ** 32 - 2)

    expect(pick(['a', 'b', 'c'])).toBe('c')
    expect(spy).toHaveBeenCalledTimes(1)
  })
})

test('allWaypoints はマップの地点と特殊地点の両方を持つ', () => {
  expect(new Set(allWaypoints.map(w => w.kind))).toEqual(new Set(['map', 'special']))
})

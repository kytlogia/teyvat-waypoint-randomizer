// @vitest-environment node
import type { RawMap } from '../scripts/fetch-waypoints'
import { describe, expect, it, vi } from 'vitest'
import { normalize } from '../scripts/fetch-waypoints'
import fixture from './fixtures/raw-maps.json'

const load = () => structuredClone(fixture) as unknown as Record<number, RawMap>

describe('normalize', () => {
  it('地点を地域と階層つきの形にする', () => {
    const warn = vi.fn()
    const { waypoints } = normalize(load(), warn)

    expect(waypoints.map(w => w.id)).toEqual([84_110, 84_121, 106_221, 107_298])
    expect(waypoints[1]).toEqual({ kind: 'map', id: 84_121, labelId: 3, region: 'sacred-mountain', mapId: 36, x: 281, y: -194.5, floorId: 223 })
    expect(waypoints[3]).toMatchObject({ region: 'snezhnaya', mapId: 2, floorId: null })
    expect(warn).not.toHaveBeenCalled()
  })

  it('マップ情報と階層をまとめる', () => {
    const { maps } = normalize(load(), vi.fn())

    expect(maps[36]).toEqual({
      name: '古の聖山',
      version: 'bb19ccbed47e8d9dca730050219d0b90',
      origin: [2200, 1823],
      totalSize: [4096, 4096],
      minZoom: -4,
      maxZoom: 0,
      floors: {
        223: {
          name: '聖山の心',
          overlay: { url: expect.stringContaining('https://'), l_x: 96, l_y: -590, r_x: 982, r_y: 253 },
        },
      },
    })
  })

  it('ルートラベル 1 の子孫だけを、重複なくアイコンつきで集める', () => {
    const { labels } = normalize(load(), vi.fn())

    expect(labels.map(l => l.id)).toEqual([2, 3, 518])
    expect(labels[0]).toEqual({ id: 2, name: '七天神像', icon: expect.stringContaining('https://') })
  })

  it.each([[9, 'sea-of-bygone-eras'], [14, 'temple-of-space'], [15, 'frostmoon']])('area_id %i は %s にする', (areaId, region) => {
    const raw = load()
    raw[2]!.points.point_list[0]!.area_id = areaId
    const warn = vi.fn()

    expect(normalize(raw, warn).waypoints.map(w => w.region)).toContain(region)
    expect(warn).not.toHaveBeenCalled()
  })

  it('未知の area_id は警告して除外する', () => {
    const raw = load()
    raw[2]!.points.point_list[0]!.area_id = 999
    const warn = vi.fn()

    expect(normalize(raw, warn).waypoints).toHaveLength(3)
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('area_id 999 の地点を 1 件'))
  })

  it('アイコンの無い種別は警告する', () => {
    const raw = load()
    for (const map of Object.values(raw)) {
      map.labels.tree[0]!.children![0]!.icon = ''
    }
    const warn = vi.fn()
    normalize(raw, warn)

    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('「七天神像」にアイコンがありません'))
  })
})

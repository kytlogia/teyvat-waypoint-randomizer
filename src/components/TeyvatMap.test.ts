import type { MapWaypoint, SpecialWaypoint } from '@/types'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { labels, maps } from '@/data'
import { toLatLng } from '@/map'
import TeyvatMap from './TeyvatMap.vue'

// Leaflet は描画せず、作られたレイヤーと呼び出しだけを記録する
const fake = vi.hoisted(() => {
  class Layer {
    group?: Group
    setOpacity = vi.fn()
    constructor (public type: string, public args: unknown[]) {}
    addTo (target: Group | object) {
      if (target instanceof Group) {
        this.group = target
        target.layers.push(this)
      } else {
        live.add(this)
      }
      return this
    }

    remove () {
      live.delete(this)
      return this
    }
  }
  class Group extends Layer {
    layers: Layer[] = []
    clearLayers () {
      this.layers = []
    }
  }
  const live = new Set<Layer>()
  const map = { setView: vi.fn(), setMinZoom: vi.fn(), remove: vi.fn() }
  const make = (type: string) => vi.fn((...args: unknown[]) => new Layer(type, args))
  return {
    live,
    map,
    Group,
    leaflet: {
      extend: Object.assign,
      CRS: { Simple: {} },
      Transformation: class {},
      Map: class {
        constructor () {
          return map
        }
      },
      layerGroup: () => new Group('group', []),
      tileLayer: make('tile'),
      imageOverlay: make('overlay'),
      marker: make('marker'),
      circleMarker: make('circle'),
      icon: vi.fn((options: unknown) => ({ options })),
    },
  }
})
vi.mock('leaflet', () => ({ default: fake.leaflet }))

const L = fake.leaflet
const selection = () => [...fake.live].find(l => l instanceof fake.Group) as InstanceType<typeof fake.Group>
const selected = (type: string) => selection().layers.filter(l => l.type === type)
const tiles = () => [...fake.live].filter(l => l.type === 'tile')

const ground: MapWaypoint = { kind: 'map', id: 3, labelId: 3, region: 'mondstadt', mapId: 2, x: 373.5, y: 145.5, floorId: null }
const floorId = Number(Object.keys(maps[2]!.floors).find(id => maps[2]!.floors[Number(id)]!.overlay.url))
const underground: MapWaypoint = { ...ground, id: 4, labelId: 2, x: -100, y: 200, floorId }
const enkanomiya: MapWaypoint = { ...ground, id: 5, region: 'enkanomiya', mapId: 7, x: 10, y: 20 }
const abyss: SpecialWaypoint = { kind: 'special', id: -1, region: 'special', name: '深境螺旋' }

beforeEach(() => {
  vi.clearAllMocks()
  fake.live.clear()
})

describe('TeyvatMap', () => {
  it('地点が無いときはテイワットを表示するだけ', () => {
    mount(TeyvatMap, { props: { waypoint: null } })

    expect(tiles()).toHaveLength(1)
    expect(L.tileLayer.mock.calls[0]![1]).toMatchObject({ maxNativeZoom: -1, noWrap: true, bounds: [[0, 0], [32_768, 36_864]] })
    expect(selection().layers).toHaveLength(0)
  })

  it('地点にアイコンと、同じ位置の赤い丸を出して移動する', () => {
    mount(TeyvatMap, { props: { waypoint: ground } })
    const pos = toLatLng(maps[2]!, ground.x, ground.y)

    const [marker] = selected('marker')
    const [circle] = selected('circle')
    expect(marker!.args[0]).toEqual(pos)
    expect(marker!.args[1]).toMatchObject({ alt: '' })
    expect(L.icon).toHaveBeenCalledWith(expect.objectContaining({ iconUrl: labels.get(3)!.icon }))
    expect(circle!.args[0]).toEqual(pos)
    expect(circle!.args[1]).toMatchObject({ color: 'red', fill: false })
    expect(fake.map.setView).toHaveBeenLastCalledWith(pos, 0, { animate: false })
    expect(selected('overlay')).toHaveLength(0)
  })

  it('アイコンの無い種別でも赤い丸は出す', () => {
    mount(TeyvatMap, { props: { waypoint: { ...ground, labelId: -999 } } })

    expect(selected('marker')).toHaveLength(0)
    expect(selected('circle')).toHaveLength(1)
  })

  it('階層の地点は overlay を重ねて地上を暗くし、地上の地点に戻ると消す', async () => {
    const wrapper = mount(TeyvatMap, { props: { waypoint: underground } })
    const { url, l_x, l_y, r_x, r_y } = maps[2]!.floors[floorId]!.overlay

    expect(selected('overlay').map(l => l.args.slice(0, 2))).toEqual([
      [url, [toLatLng(maps[2]!, l_x, l_y), toLatLng(maps[2]!, r_x, r_y)]],
    ])
    expect(tiles()[0]!.setOpacity).toHaveBeenLastCalledWith(expect.any(Number))
    expect(tiles()[0]!.setOpacity.mock.lastCall![0]).toBeLessThan(1)

    await wrapper.setProps({ waypoint: ground })

    expect(selected('overlay')).toHaveLength(0)
    expect(selected('marker')).toHaveLength(1)
    expect(selected('circle')).toHaveLength(1)
    expect(tiles()[0]!.setOpacity).toHaveBeenLastCalledWith(1)
  })

  it('特殊地点では前の表示を消し、地図はそのままにする', async () => {
    const wrapper = mount(TeyvatMap, { props: { waypoint: underground } })
    const setViewCalls = fake.map.setView.mock.calls.length

    await wrapper.setProps({ waypoint: abyss })

    expect(selection().layers).toHaveLength(0)
    expect(fake.map.setView).toHaveBeenCalledTimes(setViewCalls)
    expect(tiles()).toHaveLength(1)
    expect(tiles()[0]!.setOpacity).toHaveBeenLastCalledWith(1)
  })

  it('別のマップの地点ではタイルを差し替え、同じマップでは作り直さない', async () => {
    const wrapper = mount(TeyvatMap, { props: { waypoint: ground } })
    await wrapper.setProps({ waypoint: underground })
    expect(L.tileLayer).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ waypoint: enkanomiya })

    expect(L.tileLayer).toHaveBeenCalledTimes(2)
    expect(tiles()).toHaveLength(1)
    expect(L.tileLayer.mock.calls[1]![1]).toMatchObject({ bounds: [[0, 0], [4096, 4096]] })
    const layer = tiles()[0] as unknown as { getTileUrl: (c: { x: number, y: number, z: number }) => string }
    expect(layer.getTileUrl({ x: 1, y: 2, z: -3 })).toBe(`https://act-webstatic.hoyoverse.com/map_manage/map/7/${maps[7]!.version}/1_2_N3.webp`)
    expect(fake.map.setView).toHaveBeenLastCalledWith(toLatLng(maps[7]!, 10, 20), 0, { animate: false })
  })

  it.each([[34, -4], [37, -2], [40, -3]])('map %i は minZoom %i より先の縮尺のタイルを要求しない', (mapId, minZoom) => {
    mount(TeyvatMap, { props: { waypoint: { ...ground, mapId } } })

    expect(L.tileLayer.mock.lastCall![1]).toMatchObject({ minZoom, minNativeZoom: minZoom, maxNativeZoom: -1 })
    expect(fake.map.setMinZoom).toHaveBeenLastCalledWith(minZoom)
  })

  // 逆順だと、ズームが minZoom より小さいときに Leaflet が元の中心へ戻してしまう
  it('別のマップに切り替えるときは、移動してから minZoom を変える', async () => {
    const wrapper = mount(TeyvatMap, { props: { waypoint: null } })
    vi.clearAllMocks()

    await wrapper.setProps({ waypoint: { ...ground, mapId: 37 } })

    const moved = fake.map.setView.mock.invocationCallOrder[0]!
    expect(moved).toBeLessThan(L.tileLayer.mock.invocationCallOrder[0]!)
    expect(moved).toBeLessThan(fake.map.setMinZoom.mock.invocationCallOrder[0]!)
  })

  it('アンマウントで地図を破棄する', () => {
    mount(TeyvatMap, { props: { waypoint: null } }).unmount()

    expect(fake.map.remove).toHaveBeenCalledOnce()
  })
})

<script setup lang="ts">
  import type { Waypoint } from '@/types'
  import L from 'leaflet'
  import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
  import { labels, maps } from '@/data'
  import { tileBounds, tileUrl, toLatLng } from '@/map'
  import 'leaflet/dist/leaflet.css'

  const props = defineProps<{ waypoint: Waypoint | null }>()

  /** 表示の拡大上限。タイルは N1（zoom -1）までなので、それより先は拡大表示になる */
  const MAX_ZOOM = 1
  const FOCUS_ZOOM = 0
  const DEFAULT_MAP_ID = 2
  const ICON_SIZE = 32
  /** 階層を表示するときの地上タイルの不透明度（背景が黒なので暗くなる） */
  const DIMMED_OPACITY = 0.35

  const crs = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1, 0, 1, 0) })

  const el = useTemplateRef('el')
  let map: L.Map | undefined
  let tiles: L.TileLayer | undefined
  let tilesMapId: number | undefined
  /** 選んだ地点のアイコン・赤い丸・階層の画像。地点が変わるたびに全部消す */
  const selection = L.layerGroup()

  function showMap (mapId: number) {
    if (!map || mapId === tilesMapId) {
      return
    }
    const info = maps[mapId]!
    tiles?.remove()
    tiles = L.tileLayer('', {
      minZoom: info.minZoom,
      maxZoom: MAX_ZOOM,
      minNativeZoom: info.minZoom,
      maxNativeZoom: -1,
      bounds: tileBounds(info),
      noWrap: true,
    })
    tiles.getTileUrl = c => tileUrl(mapId, info, c.x, c.y, c.z)
    tiles.addTo(map)
    map.setMinZoom(info.minZoom)
    tilesMapId = mapId
  }

  function render (waypoint: Waypoint | null) {
    if (!map) {
      return
    }
    selection.clearLayers()
    tiles?.setOpacity(1)
    // 特殊地点は地図に描かず、今の表示のままにする
    if (!waypoint || waypoint.kind === 'special') {
      return
    }

    const info = maps[waypoint.mapId]!
    const pos = toLatLng(info, waypoint.x, waypoint.y)
    // showMap より先に、アニメーションなしで移動する。今のズームが新しいマップの minZoom より小さいまま
    // showMap すると Leaflet が setZoom を予約し、あとから元の中心に戻される
    map.setView(pos, FOCUS_ZOOM, { animate: false })
    showMap(waypoint.mapId)

    const floor = waypoint.floorId === null ? undefined : info.floors[waypoint.floorId]
    if (floor) {
      const { url, l_x, l_y, r_x, r_y } = floor.overlay
      tiles?.setOpacity(DIMMED_OPACITY)
      L.imageOverlay(url, [toLatLng(info, l_x, l_y), toLatLng(info, r_x, r_y)], { interactive: false }).addTo(selection)
    }

    // アイコンが読めなくても丸は出す（丸は別のレイヤー。alt が空なので壊れた画像の表示も出ない）
    const iconUrl = labels.get(waypoint.labelId)?.icon
    if (iconUrl) {
      L.marker(pos, {
        icon: L.icon({ iconUrl, iconSize: [ICON_SIZE, ICON_SIZE] }),
        // 既定の 'Marker' だと、アイコンが読めないときにその文字が出る
        alt: '',
        interactive: false,
        keyboard: false,
      }).addTo(selection)
    }
    // circleMarker の radius は画面上の px なので、ズームしてもアイコンを囲む大きさのまま
    L.circleMarker(pos, { radius: ICON_SIZE / 2 + 6, color: 'red', weight: 4, fill: false, interactive: false }).addTo(selection)
  }

  onMounted(() => {
    map = new L.Map(el.value!, { crs, maxZoom: MAX_ZOOM, zoomSnap: 0.5, attributionControl: false })
    showMap(DEFAULT_MAP_ID)
    map.setView(toLatLng(maps[DEFAULT_MAP_ID]!, 0, 0), -3)
    selection.addTo(map)
    render(props.waypoint)
  })

  watch(() => props.waypoint, render)

  onBeforeUnmount(() => {
    map?.remove()
    map = undefined
  })
</script>

<template>
  <div ref="el" class="teyvat-map" />
</template>

<style scoped lang="scss">
.teyvat-map {
  width: 100%;
  height: 100%;

  // Leaflet の既定の背景（灰色）を上書きする。階層表示で地上を暗くするのに使う
  &.leaflet-container {
    background: #000;
  }
}
</style>

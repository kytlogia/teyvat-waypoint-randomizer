// 地図の座標とタイルの計算（docs/spike.md「タイルと座標」）。Leaflet に依存しない純粋関数にしてある
import type { MapInfo, MapWaypoint } from './types.ts'

/** API の座標 (x, y) を Leaflet の [lat, lng] にする。CRS.Simple を transformation(1,0,1,0) にした前提 */
export function toLatLng (info: MapInfo, x: number, y: number): [number, number] {
  return [y + info.origin[1], x + info.origin[0]]
}

/** タイル全体の範囲。タイルレイヤーの bounds に使い、外側のタイルを要求しないようにする */
export function tileBounds (info: MapInfo): [[number, number], [number, number]] {
  return [[0, 0], [info.totalSize[1], info.totalSize[0]]]
}

/** タイル画像の URL。zoom -1 が N1 で、N0 は無い */
export function tileUrl (mapId: number, info: MapInfo, x: number, y: number, zoom: number): string {
  return `https://act-webstatic.hoyoverse.com/map_manage/map/${mapId}/${info.version}/${x}_${y}_N${-zoom}.webp`
}

/** 公式マップでこの地点を開く URL。center は y,x の順。階層は URL で指定できない */
export function officialMapUrl ({ mapId, labelId, x, y }: MapWaypoint): string {
  return `https://act.hoyolab.com/ys/app/interactive-map/index.html?lang=ja-jp#/map/${mapId}?shown_types=${labelId}&center=${y},${x}&zoom=-1.00`
}

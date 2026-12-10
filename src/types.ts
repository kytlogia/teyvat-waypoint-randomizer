import type { RegionId } from './regions.ts'

/** 座標のある地点（src/data/waypoints.json） */
export interface MapWaypoint {
  kind: 'map'
  id: number
  labelId: number
  region: Exclude<RegionId, 'special'>
  mapId: number
  x: number
  y: number
  floorId: number | null
}

/** マップ上に表示できない地点（src/data/special-waypoints.ts） */
export interface SpecialWaypoint {
  kind: 'special'
  id: number
  region: 'special'
  name: string
}

export type Waypoint = MapWaypoint | SpecialWaypoint

export interface Floor {
  name: string
  overlay: { url: string, l_x: number, l_y: number, r_x: number, r_y: number }
}

/** src/data/maps.json の値（キーは map_id） */
export interface MapInfo {
  name: string
  version: string
  origin: [number, number]
  /** タイル全体の画素数 [幅, 高さ]。タイルレイヤーの bounds に使う */
  totalSize: [number, number]
  minZoom: number
  maxZoom: number
  floors: Record<number, Floor>
}

/** src/data/labels.json */
export interface Label {
  id: number
  name: string
  icon: string
}

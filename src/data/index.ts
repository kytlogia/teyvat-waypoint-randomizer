import type { Label, MapInfo, MapWaypoint, Waypoint } from '../types.ts'
import labelsJson from './labels.json'
import mapsJson from './maps.json'
import { specialWaypoints } from './special-waypoints.ts'
import waypoints from './waypoints.json'

/** 抽選対象の全地点。JSON は kind / region が string と推論されるので、ここで型を付ける */
export const allWaypoints: Waypoint[] = [...waypoints as MapWaypoint[], ...specialWaypoints]

/** マップ情報（キーは map_id）。JSON は origin などがタプルと推論されないので、ここで型を付ける */
export const maps = mapsJson as unknown as Record<number, MapInfo>

/** 種別（キーは label_id） */
export const labels = new Map((labelsJson as Label[]).map(l => [l.id, l]))

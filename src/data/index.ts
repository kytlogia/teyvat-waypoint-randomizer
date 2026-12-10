import type { MapWaypoint, Waypoint } from '../types.ts'
import { specialWaypoints } from './special-waypoints.ts'
import waypoints from './waypoints.json'

/** 抽選対象の全地点。JSON は kind / region が string と推論されるので、ここで型を付ける */
export const allWaypoints: Waypoint[] = [...waypoints as MapWaypoint[], ...specialWaypoints]

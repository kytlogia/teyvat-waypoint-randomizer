import type { RegionId } from './regions.ts'
import type { Waypoint } from './types.ts'

export interface Filter {
  regions: Set<RegionId>
  /** false なら地下などの階層にある地点を除く */
  includeLayers: boolean
}

export function filterWaypoints (all: Waypoint[], { regions, includeLayers }: Filter) {
  return all.filter(w =>
    regions.has(w.region) && (includeLayers || w.kind === 'special' || w.floorId == null),
  )
}

/** 一様ランダムに1つ選ぶ。空なら undefined */
export function pick<T> (list: T[]): T | undefined {
  if (list.length === 0) {
    return undefined
  }

  // 剰余の偏りを避けるため、length の倍数に収まらない端の乱数は引き直す
  const limit = 2 ** 32 - (2 ** 32 % list.length)
  const buf = new Uint32Array(1)
  do {
    crypto.getRandomValues(buf)
  } while (buf[0]! >= limit)

  return list[buf[0]! % list.length]
}

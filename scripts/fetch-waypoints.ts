// HoYoLAB テイワットマップからワープポイントのデータを取得して src/data/ に書き出す（npm run fetch）
// API の仕様は docs/spike.md を参照
import type { Floor, Label, MapInfo, MapWaypoint } from '../src/types.ts'
import { writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { regionOfArea } from '../src/regions.ts'

const BASE = 'https://sg-public-api-static.hoyolab.com/common/map_user/ys_obc'
const MAP_IDS = [2, 7, 9, 34, 36, 37, 40]
const ROOT_LABEL_ID = 1
const INTERVAL_MS = 1000

interface LabelNode {
  id: number
  name: string
  icon: string
  children?: LabelNode[]
}

export interface RawMap {
  info: {
    info: {
      name: string
      detail_v2: { map_version: string, origin: [number, number], total_size: [number, number], min_zoom: number, max_zoom: number }
    }
  }
  points: {
    point_list: {
      id: number
      label_id: number
      area_id: number
      x_pos: number
      y_pos: number
      point_group: { floor_id: number } | null
    }[]
  }
  groups: { list: { floors: { id: number, floor_name: string, overlay: Floor['overlay'] }[] }[] }
  labels: { tree: LabelNode[] }
}

// ---- 取得 ----

async function get<T> (path: string, mapId: number): Promise<T> {
  await sleep(INTERVAL_MS)
  const url = `${BASE}/${path}${path.includes('?') ? '&' : '?'}map_id=${mapId}&app_sn=ys_obc&lang=ja-jp`
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) })
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${url}`)
  }
  const body = await res.json() as { retcode: number, message: string, data: T }
  if (body.retcode !== 0) {
    throw new Error(`retcode ${body.retcode} ${body.message}: ${url}`)
  }
  return body.data
}

export async function fetchMap (mapId: number): Promise<RawMap> {
  // 負荷をかけないよう、並列にせず順番に取得する
  return {
    info: await get('v3/map/info', mapId),
    points: await get(`v3/map/point/list?label_ids=${ROOT_LABEL_ID}`, mapId),
    groups: await get('v2/map/point_group', mapId),
    labels: await get('v2/map/label/tree', mapId),
  }
}

// ---- 正規化 ----

function descendants (node: LabelNode): LabelNode[] {
  return (node.children ?? []).flatMap(c => [c, ...descendants(c)])
}

export function normalize (rawMaps: Record<number, RawMap>, warn: (message: string) => void = console.warn) {
  const waypoints: MapWaypoint[] = []
  const maps: Record<number, MapInfo> = {}
  const labels = new Map<number, Label>()
  const unknownAreas = new Map<number, number>()

  for (const [key, raw] of Object.entries(rawMaps)) {
    const mapId = Number(key)
    const { name, detail_v2: detail } = raw.info.info

    const floors: Record<number, Floor> = {}
    for (const floor of raw.groups.list.flatMap(g => g.floors)) {
      const { url, l_x, l_y, r_x, r_y } = floor.overlay
      floors[floor.id] = { name: floor.floor_name, overlay: { url, l_x, l_y, r_x, r_y } }
    }

    maps[mapId] = {
      name,
      version: detail.map_version,
      origin: detail.origin,
      totalSize: detail.total_size,
      minZoom: detail.min_zoom,
      maxZoom: detail.max_zoom,
      floors,
    }

    const root = raw.labels.tree.find(n => n.id === ROOT_LABEL_ID)
    if (!root) {
      throw new Error(`map ${mapId}: ルートラベル id=${ROOT_LABEL_ID} がありません`)
    }
    for (const { id, name, icon } of descendants(root)) {
      labels.set(id, { id, name, icon })
    }

    for (const p of raw.points.point_list) {
      const region = regionOfArea(p.area_id)
      if (!region || region === 'special') {
        unknownAreas.set(p.area_id, (unknownAreas.get(p.area_id) ?? 0) + 1)
        continue
      }
      const floorId = p.point_group?.floor_id ?? null
      if (floorId !== null && !floors[floorId]) {
        warn(`地点 ${p.id}: floor ${floorId} が point_group にありません`)
      }
      waypoints.push({ kind: 'map', id: p.id, labelId: p.label_id, region, mapId, x: p.x_pos, y: p.y_pos, floorId })
    }
  }

  for (const [areaId, count] of unknownAreas) {
    warn(`未知の area_id ${areaId} の地点を ${count} 件除外しました。src/regions.ts に追記してください`)
  }
  for (const label of labels.values()) {
    if (!label.icon) {
      warn(`種別 ${label.id}「${label.name}」にアイコンがありません`)
    }
  }
  for (const labelId of new Set(waypoints.map(w => w.labelId))) {
    if (!labels.has(labelId)) {
      warn(`種別 ${labelId} が label tree にありません`)
    }
  }

  return {
    waypoints: waypoints.toSorted((a, b) => a.id - b.id),
    maps,
    labels: [...labels.values()].toSorted((a, b) => a.id - b.id),
  }
}

// ---- 実行 ----

async function main () {
  const rawMaps: Record<number, RawMap> = {}
  for (const mapId of MAP_IDS) {
    console.log(`map ${mapId} を取得中...`)
    rawMaps[mapId] = await fetchMap(mapId)
    // 空の応答で既存のデータを上書きしない
    if (rawMaps[mapId].points.point_list.length === 0) {
      throw new Error(`map ${mapId}: ワープポイントが 0 件です`)
    }
  }

  const data = normalize(rawMaps)
  for (const [name, value] of Object.entries(data)) {
    await writeFile(new URL(`../src/data/${name}.json`, import.meta.url), JSON.stringify(value, null, 2) + '\n')
  }

  const counts = Object.groupBy(data.waypoints, w => w.region)
  for (const [region, list] of Object.entries(counts)) {
    console.log(`${region}: ${list.length}（うち階層 ${list.filter(w => w.floorId !== null).length}）`)
  }
  console.log(`合計 ${data.waypoints.length} 件、種別 ${data.labels.length} 件`)
}

if (import.meta.main) {
  await main()
}

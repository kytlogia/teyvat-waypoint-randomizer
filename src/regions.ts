export const REGIONS = [
  { id: 'mondstadt', name: 'モンド', areaId: 1 },
  { id: 'liyue', name: '璃月', areaId: 2 },
  { id: 'inazuma', name: '稲妻', areaId: 3 },
  { id: 'sumeru', name: 'スメール', areaId: 4 },
  { id: 'fontaine', name: 'フォンテーヌ', areaId: 8 },
  { id: 'natlan', name: 'ナタ', areaId: 11 },
  { id: 'nodkrai', name: 'ナド・クライ', areaId: 13 },
  { id: 'snezhnaya', name: 'スネージナヤ', areaId: 16 },
  { id: 'enkanomiya', name: '淵下宮', areaId: 5 },
  { id: 'chasm', name: '層岩巨淵・地下鉱区', areaId: 6 },
  { id: 'sacred-mountain', name: '古の聖山', areaId: 12 },
  { id: 'sea-of-bygone-eras', name: '往日の海', areaId: 9 },
  { id: 'temple-of-space', name: '空の神殿', areaId: 14 },
  { id: 'frostmoon', name: '霜月', areaId: 15 },
  { id: 'special', name: '特殊（マップ外）', areaId: null },
] as const

export type RegionId = typeof REGIONS[number]['id']

/** HoYoLAB の area_id に対応する地域。知らない area_id なら undefined */
export function regionOfArea (areaId: number) {
  return REGIONS.find(r => r.areaId === areaId)?.id
}

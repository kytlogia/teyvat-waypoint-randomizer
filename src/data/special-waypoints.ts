import type { SpecialWaypoint } from '../types.ts'

// HoYoLAB の API に無い地点なので手書きする。id は API の地点と重ならないよう負の数にする
export const specialWaypoints: SpecialWaypoint[] = [
  { kind: 'special', id: -1, region: 'special', name: '深境螺旋' },
  { kind: 'special', id: -2, region: 'special', name: '幻想シアター（控室）' },
  { kind: 'special', id: -3, region: 'special', name: '幽境の激戦' },
]
